import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

afterEach(cleanup);
import { JobOfferPanel } from "./JobOfferPanel";
import type { MatchResult } from "../types";

const noop = () => {};

test("renders URL input, text area and Load button", () => {
  render(
    <JobOfferPanel
      keywords={[]}
      matchResult={null}
      onLoad={noop}
      onFetchUrl={noop}
    />,
  );
  expect(screen.getByLabelText(/job offer url/i)).toBeTruthy();
  expect(screen.getByLabelText(/paste job offer text/i)).toBeTruthy();
  expect(screen.getByRole("button", { name: /^load$/i })).toBeTruthy();
});

test("Load button passes the pasted text to onLoad", () => {
  const onLoad = vi.fn();
  render(
    <JobOfferPanel
      keywords={[]}
      matchResult={null}
      onLoad={onLoad}
      onFetchUrl={noop}
    />,
  );
  fireEvent.change(screen.getByLabelText(/paste job offer text/i), {
    target: { value: "We need a Go developer" },
  });
  fireEvent.click(screen.getByRole("button", { name: /^load$/i }));
  expect(onLoad).toHaveBeenCalledWith("We need a Go developer");
});

test("Load from URL passes the url and a fill callback to onFetchUrl", () => {
  const onFetchUrl = vi.fn();
  render(
    <JobOfferPanel
      keywords={[]}
      matchResult={null}
      onLoad={noop}
      onFetchUrl={onFetchUrl}
    />,
  );
  fireEvent.change(screen.getByLabelText(/job offer url/i), {
    target: { value: "https://example.com/job" },
  });
  fireEvent.click(screen.getByRole("button", { name: /load from url/i }));
  expect(onFetchUrl).toHaveBeenCalledWith(
    "https://example.com/job",
    expect.any(Function),
  );
});
test("shows all detected skills as colored tags when keywords and matchResult are set", () => {
  const matchResult: MatchResult = { matched: ["Go"], unmatched: ["COBOL"] };
  render(
    <JobOfferPanel
      keywords={["Go", "COBOL"]}
      matchResult={matchResult}
      onLoad={noop}
      onFetchUrl={noop}
    />,
  );
  expect(screen.getByText(/detected skills \(2\)/i)).toBeTruthy();
  const goTag = screen.getByText("Go");
  const cobolTag = screen.getByText("COBOL");
  expect(goTag.className).toContain("tag-matched");
  expect(cobolTag.className).toContain("tag-unmatched");
});

test("all detected skills show as unmatched when matchResult is null", () => {
  render(
    <JobOfferPanel
      keywords={["Go", "Docker"]}
      matchResult={null}
      onLoad={noop}
      onFetchUrl={noop}
    />,
  );
  expect(screen.getByText(/detected skills \(2\)/i)).toBeTruthy();
  expect(screen.getByText("Go").className).toContain("tag-unmatched");
  expect(screen.getByText("Docker").className).toContain("tag-unmatched");
});
