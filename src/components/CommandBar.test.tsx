import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { CommandBar } from "./CommandBar";

describe("CommandBar", () => {
  it("renders the input and submit button", () => {
    render(<CommandBar onSend={vi.fn()} isStreaming={false} />);
    expect(screen.getByTestId("command-input")).toBeInTheDocument();
    expect(screen.getByTestId("command-submit")).toBeInTheDocument();
  });

  it("calls onSend when form is submitted", () => {
    const onSend = vi.fn();
    render(<CommandBar onSend={onSend} isStreaming={false} />);

    const input = screen.getByTestId("command-input");
    fireEvent.change(input, { target: { value: "test message" } });
    fireEvent.submit(screen.getByTestId("command-bar"));

    expect(onSend).toHaveBeenCalledWith("test message");
  });

  it("clears input after sending", () => {
    const onSend = vi.fn();
    render(<CommandBar onSend={onSend} isStreaming={false} />);

    const input = screen.getByTestId("command-input") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "test message" } });
    fireEvent.submit(screen.getByTestId("command-bar"));

    expect(input.value).toBe("");
  });

  it("disables input when streaming", () => {
    render(<CommandBar onSend={vi.fn()} isStreaming={true} />);
    expect(screen.getByTestId("command-input")).toBeDisabled();
  });

  it("does not send empty messages", () => {
    const onSend = vi.fn();
    render(<CommandBar onSend={onSend} isStreaming={false} />);
    fireEvent.submit(screen.getByTestId("command-bar"));
    expect(onSend).not.toHaveBeenCalled();
  });

  it("does not send whitespace-only messages", () => {
    const onSend = vi.fn();
    render(<CommandBar onSend={onSend} isStreaming={false} />);

    const input = screen.getByTestId("command-input");
    fireEvent.change(input, { target: { value: "   " } });
    fireEvent.submit(screen.getByTestId("command-bar"));

    expect(onSend).not.toHaveBeenCalled();
  });
});
