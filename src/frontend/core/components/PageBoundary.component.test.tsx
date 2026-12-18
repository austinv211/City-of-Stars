import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Link, MemoryRouter, Outlet, Route, Routes } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { PageBoundary } from "./PageBoundary";

function Boom(): never {
  throw new Error("The frenzy face broke");
}

function Shell() {
  return (
    <div>
      <nav>
        <Link to="/fine">Fine page</Link>
      </nav>
      <PageBoundary>
        <Outlet />
      </PageBoundary>
    </div>
  );
}

/** Plan frenzy-art-and-dm-list R3; decision 0095. */
describe("PageBoundary (R3)", () => {
  it("R3: a page that fails shows the error inside the app, and another page clears it", async () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => undefined);
    render(
      <MemoryRouter initialEntries={["/boom"]}>
        <Routes>
          <Route element={<Shell />}>
            <Route path="/boom" element={<Boom />} />
            <Route path="/fine" element={<p>All well</p>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByText("Something went wrong")).toBeInTheDocument();
    expect(screen.getByText("The frenzy face broke")).toBeInTheDocument();
    expect(logged).toHaveBeenCalled();
    await userEvent.click(screen.getByRole("link", { name: "Fine page" }));
    expect(screen.getByText("All well")).toBeInTheDocument();
    expect(screen.queryByText("Something went wrong")).toBeNull();
    logged.mockRestore();
  });
});
