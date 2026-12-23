/** Navigates inside the app on a plain click; modified clicks keep the browser's behaviour (new tab, download). */
export default function AppLink({ to, onNavigate, children, ...props }) {
    function handleClick(event) {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
            return;
        }

        event.preventDefault();
        onNavigate(to);
    }

    return (
        <a href={to} onClick={handleClick} {...props}>
            {children}
        </a>
    );
}
