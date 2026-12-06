import { describe, expect, it } from "vitest";
import PAGE_COMPONENTS from "./PageRoutes";
import { DOCUMENT_TITLES, getDocumentTitle } from "./documentTitles";

describe("document titles", () => {
  it("provides an explicit title for every registered page", () => {
    expect(Object.keys(PAGE_COMPONENTS).filter((page) => !DOCUMENT_TITLES[page])).toEqual([]);
  });

  it("provides a branded title and a safe fallback", () => {
    expect(getDocumentTitle("billingPage")).toBe("Tagihan Saya | Paguyuban Usaha Sukses");
    expect(getDocumentTitle("unknown")).toBe("Paguyuban Usaha Sukses");
  });
});
