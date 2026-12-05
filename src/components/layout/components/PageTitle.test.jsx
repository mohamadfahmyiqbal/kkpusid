import React from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { expect, test, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import PageTitle from "./PageTitle";

test("wraps breadcrumbs and preserves the custom back action", async () => {
  const back = vi.fn();
  render(
    <MemoryRouter>
      <PageTitle title="Halaman anggota" customBackAction={back} breadcrumbs={[{ label: "Beranda", path: "/" }, { label: "Halaman anggota" }]} />
    </MemoryRouter>
  );
  expect(screen.getByRole("navigation", { name: "breadcrumb" }).querySelector("ol")).toHaveClass("flex-wrap");
  await userEvent.click(screen.getByRole("button", { name: "Kembali" }));
  expect(back).toHaveBeenCalledOnce();
  expect(screen.getByRole("heading", { name: "Halaman anggota" }).parentElement).toHaveStyle({ minWidth: "0" });
});
