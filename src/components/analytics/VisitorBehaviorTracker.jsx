import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  initDeviceAndAttribution,
  linkAuthenticatedUser,
  recordPageView,
  recordPageDuration,
  recordScrollDepth,
  recordButtonClick,
  recordCopyEvent,
  recordFormInteraction,
  sendVisitorDossierEmail,
  syncBehaviorWithSupabase,
} from '../../lib/visitorTracker';

export function VisitorBehaviorTracker() {
  const location = useLocation();
  const { user } = useAuth();

  const currentPath = `${location.pathname}${location.search}`;
  const currentPathRef = useRef('');
  const pageEntryTimeRef = useRef(Date.now());
  const touchedInputsRef = useRef(new WeakSet());

  // 1. Initialize device details, UTM attribution & session count on mount
  useEffect(() => {
    initDeviceAndAttribution();
  }, []);

  // 2. Link authenticated user identity, sync to Supabase & send dossier once
  useEffect(() => {
    if (user) {
      linkAuthenticatedUser(user);
      syncBehaviorWithSupabase();
      if (user.email) {
        sendVisitorDossierEmail({
          email: user.email,
          reason:
            user.provider === 'google'
              ? 'Google Sign-In Verified'
              : 'Email Account Verified',
          onceKey: `auth_${user.id}`,
        });
      }
    }
  }, [user]);

  // 3. Track route views and dwell time per route
  useEffect(() => {
    const now = Date.now();
    const prevPath = currentPathRef.current;

    if (prevPath && prevPath !== currentPath) {
      const elapsedSeconds = Math.round((now - pageEntryTimeRef.current) / 1000);
      if (elapsedSeconds > 0) {
        recordPageDuration(prevPath, elapsedSeconds);
      }
    }

    currentPathRef.current = currentPath;
    pageEntryTimeRef.current = now;
    recordPageView(currentPath, document.title);
    syncBehaviorWithSupabase();
  }, [currentPath]);

  // 4. Global click, scroll depth, copy, form focus & page unload listeners
  useEffect(() => {
    const flushDurationAndSync = () => {
      const now = Date.now();
      const elapsedSeconds = Math.round((now - pageEntryTimeRef.current) / 1000);
      if (elapsedSeconds > 0 && currentPathRef.current) {
        recordPageDuration(currentPathRef.current, elapsedSeconds);
        pageEntryTimeRef.current = now;
      }
      syncBehaviorWithSupabase({ keepalive: true });
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushDurationAndSync();
      } else if (document.visibilityState === 'visible') {
        pageEntryTimeRef.current = Date.now();
      }
    };

    const handleClick = (e) => {
      const target = e.target;
      if (!(target instanceof HTMLElement)) return;

      const clickable = target.closest(
        "button, a, input[type='submit'], [role='button']"
      );
      if (!clickable || !(clickable instanceof HTMLElement)) return;

      const text = (
        clickable.innerText ||
        clickable.getAttribute('aria-label') ||
        clickable.value ||
        ''
      )
        .trim()
        .substring(0, 80);

      const targetUrl = clickable.getAttribute('href') || undefined;
      const elementId = clickable.id || undefined;
      const elementClass =
        typeof clickable.className === 'string' && clickable.className.trim()
          ? clickable.className.trim().split(/\s+/).slice(0, 2).join('.')
          : undefined;

      if (!text && !targetUrl && !elementId) return;

      recordButtonClick({
        text: text || 'Icon/Unnamed Action',
        elementId,
        elementClass,
        targetUrl,
        page: currentPathRef.current || window.location.pathname,
      });
    };

    let scrollRafId = null;
    const handleScroll = () => {
      if (scrollRafId !== null) return;
      scrollRafId = window.requestAnimationFrame(() => {
        scrollRafId = null;
        const docHeight = document.documentElement.scrollHeight;
        const winHeight = window.innerHeight;
        if (docHeight <= 0) return;

        const maxScrollable = Math.max(1, docHeight - winHeight);
        const depth =
          docHeight <= winHeight
            ? 100
            : (window.scrollY / maxScrollable) * 100;
        recordScrollDepth(currentPathRef.current, depth);
      });
    };

    const handleCopy = () => {
      const selected = window.getSelection()?.toString() || '';
      if (selected.trim()) {
        recordCopyEvent(selected, currentPathRef.current);
      }
    };

    const handleFocusIn = (e) => {
      const target = e.target;
      if (!(target instanceof HTMLElement)) return;
      if (target.matches('input, textarea, select')) {
        if (!touchedInputsRef.current.has(target)) {
          touchedInputsRef.current.add(target);
          recordFormInteraction();
        }
      }
    };

    window.addEventListener('beforeunload', flushDurationAndSync);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('click', handleClick, { capture: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    document.addEventListener('copy', handleCopy);
    document.addEventListener('focusin', handleFocusIn);

    return () => {
      window.removeEventListener('beforeunload', flushDurationAndSync);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('click', handleClick, { capture: true });
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('copy', handleCopy);
      document.removeEventListener('focusin', handleFocusIn);
      if (scrollRafId !== null) {
        window.cancelAnimationFrame(scrollRafId);
      }
    };
  }, []);

  return null;
}
