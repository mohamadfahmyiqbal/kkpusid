import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ArticleSection from "./ArticleSection";
import UGlobal from "../../../../utils/api/UGlobal";

vi.mock("../../../../utils/api/UGlobal", () => ({
  default: { getLandingArticles: vi.fn() },
}));

describe("Artikel Terbaru", () => {
  it("shows the loading layout followed by the empty state", async () => {
    UGlobal.getLandingArticles.mockResolvedValueOnce({ data: { data: [] } });
    render(<ArticleSection />);
    expect(screen.getByRole("heading", { name: "Artikel Terbaru" })).toBeTruthy();
    expect(await screen.findByText(/Belum ada artikel/)).toBeTruthy();
  });

  it("renders returned articles", async () => {
    UGlobal.getLandingArticles.mockResolvedValueOnce({ data: { data: [{ title: "Berita uji", text: "Isi artikel" }] } });
    render(<ArticleSection />);
    expect(await screen.findByText("Berita uji")).toBeTruthy();
    expect(screen.getByText("Isi artikel")).toBeTruthy();
  });
});
