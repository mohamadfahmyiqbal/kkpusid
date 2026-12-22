import React from 'react';
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { expect, test, vi } from "vitest";
import LayoutGlobal from "./LayoutGlobal";

vi.mock("../contexts", () => ({ useProfile: () => ({ userData: { full_name: "Test Member" }, loading: false }) }));
vi.mock("../../../contexts/ThemeContext", () => ({ useTheme: () => ({ dataTheme: "light" }) }));
vi.mock("../../../hooks/useKeyboardShortcuts", () => ({ useKeyboardShortcuts: () => {} }));
vi.mock("../../../hooks/useLayoutState", () => ({ useLayoutState: () => ({ isDesktop: true }) }));
vi.mock("../../../hooks/usePageConfig", () => ({ usePageConfig: () => ({ pageConfig: {}, showPageNavigation: false }) }));
vi.mock("./Header", () => ({ default: () => null }));
vi.mock("./Sidebar", () => ({ default: () => null }));
vi.mock("./Footer", () => ({ default: () => null }));

test("authenticated content is rendered within the shared main container", () => {
  render(<MemoryRouter><LayoutGlobal><div>Member content</div></LayoutGlobal></MemoryRouter>);
  expect(screen.getByText("Member content").closest("main")).toHaveClass("container-fluid", "dashboard-main-content");
});
