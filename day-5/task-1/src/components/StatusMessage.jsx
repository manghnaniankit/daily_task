export default function StatusMessage({ type, message, onRetry }) {
  return (
    <div className={`status-box status-${type}`}>
      <p>{message}</p>
      {type === 'error' && onRetry && (
        <button type="button" className="retry-btn" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}
