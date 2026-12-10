import { useEffect, useRef } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';

interface UseAndroidBackOptions {
  /**
   * 返回 true 表示当前返回事件已被应用内消费（关闭弹窗/抽屉或返回上一级页面），不会退出应用；
   * 返回 false 表示已处于首页根层级，触发“再按一次退出”逻辑。
   */
  onBack: () => boolean;
  onShowExitToast: () => void;
}

/**
 * 统一拦截 Android 实体返回键 / 全面屏侧滑返回手势（Capacitor Native App 插件）
 * 以及移动端浏览器 popstate 返回事件，防止误退出 App。
 */
export function useAndroidBack({ onBack, onShowExitToast }: UseAndroidBackOptions) {
  const onBackRef = useRef(onBack);
  const onToastRef = useRef(onShowExitToast);
  const lastRootBackAtRef = useRef<number>(0);

  onBackRef.current = onBack;
  onToastRef.current = onShowExitToast;

  useEffect(() => {
    // 1. Capacitor Android 原生返回键监听（覆盖实体键与 Android 13/14/15 侧滑手势）
    let capHandle: { remove: () => Promise<void> } | null = null;
    if (Capacitor.isNativePlatform()) {
      CapApp.addListener('backButton', () => {
        const handled = onBackRef.current();
        if (handled) return;

        const now = Date.now();
        if (now - lastRootBackAtRef.current < 2000) {
          CapApp.exitApp();
        } else {
          lastRootBackAtRef.current = now;
          onToastRef.current();
        }
      })
        .then((handle) => {
          capHandle = handle;
        })
        .catch(() => {
          // ignore if plugin unavailable
        });
    }

    // 2. Web / WebView 浏览器历史记录兜底拦截
    const handlePopState = () => {
      const handled = onBackRef.current();
      if (handled) {
        // 重新推入一条哨兵状态，确保后续返回操作仍由应用内消费
        try {
          window.history.pushState({ cbondAppGuard: true }, '');
        } catch {
          // ignore
        }
      }
    };

    try {
      window.history.pushState({ cbondAppGuard: true }, '');
    } catch {
      // ignore
    }
    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('popstate', handlePopState);
      if (capHandle) {
        capHandle.remove().catch(() => {});
      }
    };
  }, []);
}
