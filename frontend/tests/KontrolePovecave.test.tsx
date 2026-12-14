import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import KontrolePovecave from "../src/komponente/omrezje/KontrolePovecave";

describe("KontrolePovecave", () => {
  it("prikaže odstotek in ob kliku pošlje naslednji korak", async () => {
    const priPovecavi = vi.fn();
    render(<KontrolePovecave povecava={1.1} priPovecavi={priPovecavi} />);

    expect(screen.getByRole("button", { name: /Povečava 110 %/ })).toHaveTextContent("110 %");

    await userEvent.click(screen.getByRole("button", { name: "Približaj" }));
    await userEvent.click(screen.getByRole("button", { name: "Oddalji" }));
    await userEvent.click(screen.getByRole("button", { name: /ponastavi/ }));

    expect(priPovecavi.mock.calls).toEqual([[1.25], [1], [1]]);
  });

  it("onemogoči gumba na mejah povečave", () => {
    const { rerender } = render(<KontrolePovecave povecava={0.5} priPovecavi={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Oddalji" })).toBeDisabled();

    rerender(<KontrolePovecave povecava={2} priPovecavi={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Približaj" })).toBeDisabled();
  });
});
