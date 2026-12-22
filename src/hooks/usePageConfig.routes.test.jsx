import React from 'react';
import { renderHook } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";
import PAGE_COMPONENTS from "../routes/PageRoutes";
import { jwtEncode } from "../utils/helpers";
import { usePageConfig } from "./usePageConfig";

describe("authenticated route header coverage", () => {
  const protectedPages = Object.entries(PAGE_COMPONENTS).filter(([, route]) => route.isProtected);

  it.each(protectedPages)("configures navigation for %s", (page) => {
    const token = jwtEncode({ page });
    const wrapper = ({ children }) => (
      <MemoryRouter initialEntries={[`/${token}`]}>
        <Routes><Route path="/:token" element={children} /></Routes>
      </MemoryRouter>
    );
    const { result } = renderHook(() => usePageConfig(page), { wrapper });
    if (page === "dashboard") {
      expect(result.current.showPageNavigation).toBe(false);
    } else {
      expect(result.current.showPageNavigation).toBe(true);
      expect(result.current.pageConfig.title).toBeTruthy();
      expect(result.current.pageConfig.breadcrumbs.length).toBeGreaterThanOrEqual(2);
      expect(result.current.pageConfig.breadcrumbs.at(-1).label).toBeTruthy();
    }
  });
});
