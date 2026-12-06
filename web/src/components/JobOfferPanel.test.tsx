import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

afterEach(cleanup);
import { JobOfferPanel } from "./JobOfferPanel";
import type { MatchResult } from "../types";

const noop = () => {};

test("renders URL input, text area, Load and Match buttons", () => {
  render(
    <JobOfferPanel
      matchResult={null}
      onLoad={noop}
      onFetchUrl={noop}
      onMatch={noop}
    />,
  );
  expect(screen.getByLabelText(/job offer url/i)).toBeTruthy();
  expect(screen.getByLabelText(/paste job offer text/i)).toBeTruthy();
  expect(screen.getByRole("button", { name: /^load$/i })).toBeTruthy();
  expect(screen.getByRole("button", { name: /match/i })).toBeTruthy();
});

test("Load button passes the pasted text to onLoad", () => {
  const onLoad = vi.fn();
  render(
    <JobOfferPanel
      matchResult={null}
      onLoad={onLoad}
      onFetchUrl={noop}
      onMatch={noop}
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
      matchResult={null}
      onLoad={noop}
      onFetchUrl={onFetchUrl}
      onMatch={noop}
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

test("Match button calls onMatch", () => {
  const onMatch = vi.fn();
  render(
    <JobOfferPanel
      matchResult={null}
      onLoad={noop}
      onFetchUrl={noop}
      onMatch={onMatch}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: /match/i }));
  expect(onMatch).toHaveBeenCalledTimes(1);
});

test("shows matched and unmatched keywords when matchResult is set", () => {
  const matchResult: MatchResult = { matched: ["Go"], unmatched: ["COBOL"] };
  render(
    <JobOfferPanel
      matchResult={matchResult}
      onLoad={noop}
      onFetchUrl={noop}
      onMatch={noop}
    />,
  );
  expect(screen.getByText(/^matched \(1\)/i)).toBeTruthy();
  expect(screen.getByText(/^unmatched \(1\)/i)).toBeTruthy();
  expect(screen.getByText("Go")).toBeTruthy();
  expect(screen.getByText("COBOL")).toBeTruthy();
});
