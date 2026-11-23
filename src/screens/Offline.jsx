// S45: offline or save failed. The painting turns misty. No red. "Try again" sends the saved answers.
export default function OfflineCard({ onRetry, onKeepGoing }) {
  return (
    <section className="screen offline" style={{ "--share": 0.33 }} aria-labelledby="q">
      <div className="hero mist"><img src="/img/paintings/S45.webp" alt="Watercolour painting: grey hills in mist" width="1000" height="1000" /></div>
      <div className="body">
        <div className="qhead"><h1 id="q" className="q" tabIndex={-1}>You're offline</h1></div>
        <p className="muted">Your answers are safe on this device. They will be sent when the connection returns.</p>
        <p><button type="button" className="linklike" onClick={onKeepGoing}>Keep going</button></p>
      </div>
      <footer className="foot"><span /><div className="foot-row"><span /><span className="foot-right"><button type="button" className="btn primary" onClick={onRetry}>Try again</button></span></div></footer>
    </section>
  );
}
