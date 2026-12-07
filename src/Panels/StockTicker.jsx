import { useEffect, useState } from "react";
import { apiFetch } from "../api.js";

const refreshMs = 5 * 60_000;

const dollars = new Intl.NumberFormat(undefined, {
  style: "currency",
  currency: "USD",
});

const percent = new Intl.NumberFormat(undefined, {
  style: "percent",
  signDisplay: "exceptZero",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function QuoteItem({ quote }) {
  const change = percent.format(quote.changePercent / 100);
  const isUp = change.startsWith("+");
  const isDown = change.startsWith("-");
  const direction = isUp ? "stock-up" : isDown ? "stock-down" : "";
  const arrow = isUp ? "↑" : isDown ? "↓" : "";

  return (
    <span
      className={`ticker-item cfb-game ${direction}`}
      title={`Quote time ${new Date(quote.quotedAt).toLocaleString()}`}
    >
      <strong>{quote.symbol}</strong>
      <span className="stock-value">{dollars.format(quote.price)}</span>
      <span className="stock-value stock-change">
        {arrow && <span aria-hidden="true">{arrow}</span>}
        {change}
      </span>
    </span>
  );
}

export default function StockTicker() {
  const [quotes, setQuotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    let timer;

    async function loadQuotes() {
      try {
        const response = await apiFetch("/api/stocks", {
          signal: controller.signal,
        });
        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || "Could not load stock quotes.");
        }

        if (controller.signal.aborted) return;
        setQuotes(result.quotes);
        setError("");
      } catch (requestError) {
        if (controller.signal.aborted) return;
        setError(
          requestError instanceof SyntaxError
            ? "Restart the frontend and backend."
            : requestError.message,
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          timer = setTimeout(loadQuotes, refreshMs);
        }
      }
    }

    loadQuotes();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, []);

  return (
    <section
      className="football-ticker cfb-ticker stock-ticker"
      aria-label="U.S. stock quotes"
    >
      {quotes.length === 0 ? (
        <p className={`cfb-message ${error ? "cfb-error" : ""}`} role="status">
          {loading ? "Loading stock quotes…" : error || "No quotes available."}
        </p>
      ) : (
        <div
          className="ticker-track cfb-track"
          style={{
            "--stock-scroll-duration": `${Math.max(30, quotes.length * 8)}s`,
          }}
        >
          {[0, 1].map((copy) => (
            <div className="cfb-group" key={copy} aria-hidden={copy === 1}>
              {error && (
                <span className="ticker-item">Showing previous quotes</span>
              )}
              {quotes.map((quote) => (
                <QuoteItem key={quote.symbol} quote={quote} />
              ))}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
