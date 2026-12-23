import Button from "./Button";
import Modal from "./Modal";

/** `request` is null while closed, or { title, description, confirmLabel }. Focus starts on Cancel. */
export default function ConfirmDialog({ request, isBusy, onConfirm, onCancel }) {
    return (
        <Modal
            isOpen={Boolean(request)}
            onClose={() => { if (!isBusy) onCancel(); }}
            title={request?.title}
            description={request?.description}
        >
            <div className="flex flex-wrap justify-end gap-2">
                <Button data-autofocus onClick={onCancel} disabled={isBusy}>Cancel</Button>
                <Button variant="danger" onClick={onConfirm} isLoading={isBusy}>{request?.confirmLabel}</Button>
            </div>
        </Modal>
    );
}
