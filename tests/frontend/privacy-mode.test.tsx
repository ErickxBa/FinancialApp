import { act, fireEvent, render, screen } from "@testing-library/react";
import {
  PRIVACY_AUTOLOCK_MS,
  PrivacyProvider,
  usePrivacyMode,
} from "@frontend/providers/PrivacyProvider";
import {
  formatCurrency,
  MASKED_CURRENCY_VALUE,
} from "@shared/utils/currency";

function PrivacyProbe() {
  const { isPrivacyMasked, lastAutoLockReason, togglePrivacy, formatMoney } =
    usePrivacyMode();

  return (
    <div>
      <span data-testid="masked-state">{String(isPrivacyMasked)}</span>
      <span data-testid="lock-reason">{lastAutoLockReason ?? "none"}</span>
      <span data-testid="money-value">{formatMoney(675)}</span>
      <button type="button" onClick={togglePrivacy}>
        Toggle
      </button>
    </div>
  );
}

describe("Smart Privacy Mode (Ojito) and 45s Auto-Lock", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
    Object.defineProperty(document, "visibilityState", {
      value: "visible",
      configurable: true,
    });
  });

  it("formats masked currency consistently as $••••", () => {
    expect(formatCurrency(675, { masked: true })).toBe(MASKED_CURRENCY_VALUE);
    expect(formatCurrency(675, { masked: false })).toBe("$675.00");
  });

  it("resets countdown on user activity and auto-locks after 45 seconds of inactivity", () => {
    render(
      <PrivacyProvider>
        <PrivacyProbe />
      </PrivacyProvider>
    );

    expect(screen.getByTestId("masked-state").textContent).toBe("false");
    expect(screen.getByTestId("money-value").textContent).toBe("$675.00");

    act(() => {
      jest.advanceTimersByTime(30_000);
      fireEvent.mouseMove(window);
    });

    act(() => {
      jest.advanceTimersByTime(20_000);
    });
    expect(screen.getByTestId("masked-state").textContent).toBe("false");

    act(() => {
      jest.advanceTimersByTime(PRIVACY_AUTOLOCK_MS - 20_000);
    });

    expect(screen.getByTestId("masked-state").textContent).toBe("true");
    expect(screen.getByTestId("lock-reason").textContent).toBe("inactivity");
    expect(screen.getByTestId("money-value").textContent).toBe(
      MASKED_CURRENCY_VALUE
    );
  });

  it("immediately enables privacy masking when tab/app visibility becomes hidden", () => {
    render(
      <PrivacyProvider>
        <PrivacyProbe />
      </PrivacyProvider>
    );

    expect(screen.getByTestId("masked-state").textContent).toBe("false");

    act(() => {
      Object.defineProperty(document, "visibilityState", {
        value: "hidden",
        configurable: true,
      });
      document.dispatchEvent(new Event("visibilitychange"));
    });

    expect(screen.getByTestId("masked-state").textContent).toBe("true");
    expect(screen.getByTestId("lock-reason").textContent).toBe("visibility");
    expect(screen.getByTestId("money-value").textContent).toBe(
      MASKED_CURRENCY_VALUE
    );
  });
});
