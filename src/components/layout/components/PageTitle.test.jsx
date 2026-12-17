import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import PageTitle from "./PageTitle";

describe("PageTitle navigation", () => {
  it.each([false, true])("provides a back action in breadcrumbsOnly=%s mode", (breadcrumbsOnly) => {
    const onBack = vi.fn();
    render(<MemoryRouter><PageTitle title="Detail" breadcrumbsOnly={breadcrumbsOnly} breadcrumbs={[{ label: "Beranda" }, { label: "Detail" }]} customBackAction={onBack} /></MemoryRouter>);
    expect(screen.getByRole("navigation", { name: "breadcrumb" })).toBeTruthy();
    const back = screen.getByRole("button", { name: "Kembali" });
    expect(back.className).toContain("app-page-header__back");
    fireEvent.click(back);
    expect(onBack).toHaveBeenCalledOnce();
  });

  it("renders one compact title row with a keyboard-accessible breadcrumb link", () => {
    render(<MemoryRouter><PageTitle title="Simpanan" subtitle="Kelola simpanan" breadcrumbs={[{ label: "Beranda", path: "/home" }, { label: "Simpanan" }]} /></MemoryRouter>);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    const link = screen.getByRole("button", { name: "Beranda" });
    expect(link.className).toContain("app-page-header__crumb-link");
    expect(screen.getByText("Simpanan", { selector: "h1" }).className).toContain("app-page-header__title");
  });

  it("does not duplicate the heading on breadcrumbs-only detail pages", () => {
    render(<MemoryRouter><PageTitle title="Detail" breadcrumbsOnly breadcrumbs={[{ label: "Beranda" }, { label: "Detail" }]} /></MemoryRouter>);
    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
  });
});
