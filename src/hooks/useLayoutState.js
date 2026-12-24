import React from 'react';
import { useState, useCallback, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import {
  BREAKPOINTS,
  ANIMATION_DURATION,
  TOUCH_GESTURES,
  CSS_CLASSES,
} from "../constants/layout";

export const useLayoutState = () => {
  const location = useLocation();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(
    () => window.innerWidth >= BREAKPOINTS.DESKTOP
  );
  const [isTransitioning, setIsTransitioning] = useState(false);
  const gesture = useRef(null);
  const lastPathname = useRef(location.pathname);

  // Hook Viewport dengan debounce
  useEffect(() => {
    let timeoutId;
    const handleResize = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        setIsDesktop(window.innerWidth >= BREAKPOINTS.DESKTOP);
      }, ANIMATION_DURATION.RESIZE_DEBOUNCE);
    };
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      clearTimeout(timeoutId);
    };
  }, []);

  // Restrict opening gestures to the screen edge and leave interactive content alone.
  useEffect(() => {
    if (isDesktop) return;

    const handleTouchStart = (e) => {
      gesture.current = null;
      if (e.touches.length !== 1) return;
      if (document.querySelector('.modal.show, [role="dialog"][aria-modal="true"], .dropdown-menu.show, .nd-panel')) return;
      const target = e.target;
      if (target instanceof Element && target.closest('input, textarea, select, button, a, [contenteditable="true"], [role="dialog"], [role="listbox"], [role="menu"], .modal, .dropdown-menu, .bp-table-wrap, .bp-tabs')) return;
      for (let node = target; node instanceof Element && node !== document.body; node = node.parentElement) {
        const style = window.getComputedStyle(node);
        if (/(auto|scroll)/.test(style.overflowX) && node.scrollWidth > node.clientWidth) return;
      }
      const { clientX, clientY } = e.touches[0];
      if (!isSidebarOpen && clientX > 24) return;
      gesture.current = { x: clientX, y: clientY };
    };

    const handleTouchEnd = (e) => {
      const start = gesture.current;
      gesture.current = null;
      if (!start || !e.changedTouches.length) return;
      const swipeDistance = e.changedTouches[0].clientX - start.x;
      const verticalDistance = Math.abs(e.changedTouches[0].clientY - start.y);
      if (Math.abs(swipeDistance) < TOUCH_GESTURES.SWIPE_THRESHOLD || Math.abs(swipeDistance) < verticalDistance * 1.5) return;

      // Swipe right to open sidebar
      if (swipeDistance > TOUCH_GESTURES.SWIPE_THRESHOLD && !isSidebarOpen) {
        setIsSidebarOpen(true);
      }
      // Swipe left to close sidebar
      else if (
        swipeDistance < -TOUCH_GESTURES.SWIPE_THRESHOLD &&
        isSidebarOpen
      ) {
        setIsSidebarOpen(false);
      }
    };

    const handleTouchMove = (e) => {
      if (e.touches.length !== 1) gesture.current = null;
    };

    document.addEventListener("touchstart", handleTouchStart, {
      passive: true,
    });
    document.addEventListener("touchend", handleTouchEnd, { passive: true });
    document.addEventListener("touchmove", handleTouchMove, { passive: true });
    const handleTouchCancel = () => { gesture.current = null; };
    document.addEventListener("touchcancel", handleTouchCancel, { passive: true });

    return () => {
      document.removeEventListener("touchstart", handleTouchStart);
      document.removeEventListener("touchend", handleTouchEnd);
      document.removeEventListener("touchmove", handleTouchMove);
      document.removeEventListener("touchcancel", handleTouchCancel);
      gesture.current = null;
    };
  }, [isDesktop, isSidebarOpen]);

  // Kelola class body untuk sidebar dengan cleanup yang benar
  useEffect(() => {
    const bodyClass = CSS_CLASSES.SIDEBAR_BODY_CLASS;
    let timeoutId;

    if (isDesktop || isSidebarOpen) { // Condition simplified for effectiveSidebarOpen
      setIsTransitioning(true);
      document.body.classList.add(bodyClass);
      timeoutId = setTimeout(
        () => setIsTransitioning(false),
        ANIMATION_DURATION.SIDEBAR_TRANSITION,
      );
    } else {
      setIsTransitioning(true);
      document.body.classList.remove(bodyClass);
      timeoutId = setTimeout(
        () => setIsTransitioning(false),
        ANIMATION_DURATION.SIDEBAR_TRANSITION,
      );
    }

    return () => {
      clearTimeout(timeoutId);
      document.body.classList.remove(bodyClass);
    };
  }, [isDesktop, isSidebarOpen]);

  // Tutup sidebar saat navigasi (Mobile)
  useEffect(() => {
    if (location.pathname !== lastPathname.current) {
      setIsTransitioning(true);
      setIsSidebarOpen(false);
      lastPathname.current = location.pathname;
      const timeoutId = setTimeout(
        () => setIsTransitioning(false),
        ANIMATION_DURATION.PAGE_TRANSITION,
      );
      return () => clearTimeout(timeoutId);
    }
  }, [location.pathname]);

  const handleToggleSidebar = useCallback(() => {
    setIsSidebarOpen((prev) => !prev);
  }, []);

  const handleCloseSidebar = useCallback(() => {
    setIsSidebarOpen(false);
  }, []);

  return {
    isSidebarOpen,
    setIsSidebarOpen,
    isDesktop,
    setIsDesktop,
    isTransitioning,
    setIsTransitioning,
    handleToggleSidebar,
    handleCloseSidebar,
  };
};
