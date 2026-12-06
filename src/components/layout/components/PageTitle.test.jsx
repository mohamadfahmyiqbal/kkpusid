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
    fireEvent.click(screen.getByRole("button", { name: "Kembali" }));
    expect(onBack).toHaveBeenCalledOnce();
  });
});
