import React, { StrictMode, useEffect } from "react";
import { act, render, screen } from "@testing-library/react";
import { LegalProvider, useLegal } from "./LegalContext";

const Consumer = ({ load = false }) => {
  const { loading, privacyPolicies, refreshPrivacyPolicies } = useLegal();
  useEffect(() => {
    if (load) refreshPrivacyPolicies();
  }, [load, refreshPrivacyPolicies]);
  return <div>{loading ? "Loading" : `Documents: ${privacyPolicies.length}`}</div>;
};

const originalFetch = global.fetch;
afterEach(() => {
  global.fetch = originalFetch;
});

test("does not request legal documents on unrelated pages such as login", () => {
  global.fetch = jest.fn();
  render(<StrictMode><LegalProvider><Consumer /></LegalProvider></StrictMode>);
  expect(global.fetch).not.toHaveBeenCalled();
});

test("shares repeated legal-page effects and renders the active documents", async () => {
  let resolveRequest;
  global.fetch = jest.fn(() => new Promise((resolve) => { resolveRequest = resolve; }));
  render(<StrictMode><LegalProvider><Consumer load /></LegalProvider></StrictMode>);
  expect(global.fetch).toHaveBeenCalledTimes(1);
  expect(global.fetch.mock.calls[0][0]).toMatch(/privacy-policy\/active$/);
  expect(screen.getByText("Loading")).toBeTruthy();
  await act(async () => {
    resolveRequest({ ok: true, json: async () => ({ success: true, data: [
      { isActive: true, createdAt: "2026-01-01" },
      { isActive: false, createdAt: "2026-01-02" },
    ] }) });
  });
  expect(screen.getByText("Documents: 1")).toBeTruthy();
});

test("keeps loading until both legal documents finish", async () => {
  const resolvers = [];
  global.fetch = jest.fn(() => new Promise((resolve) => resolvers.push(resolve)));
  const BothDocuments = () => {
    const { loading, refreshLegal } = useLegal();
    const started = React.useRef(false);
    useEffect(() => {
      if (!started.current) {
        started.current = true;
        refreshLegal();
      }
    }, [refreshLegal]);
    return <div>{loading ? "Loading both" : "Finished both"}</div>;
  };
  render(<LegalProvider><BothDocuments /></LegalProvider>);
  expect(global.fetch).toHaveBeenCalledTimes(2);
  await act(async () => {
    resolvers[0]({ ok: true, json: async () => ({ success: true, data: [] }) });
  });
  expect(screen.getByText("Loading both")).toBeTruthy();
  await act(async () => {
    resolvers[1]({ ok: false });
  });
  expect(screen.getByText("Finished both")).toBeTruthy();
});
