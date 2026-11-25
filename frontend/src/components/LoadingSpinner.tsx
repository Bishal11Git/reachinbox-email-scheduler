import { LoaderCircle } from "lucide-react";

export default function LoadingSpinner() {

    return (
        <div className="empty-state">
            <LoaderCircle
                size={36}
                className="spinner"
            />
            <p>Loading emails...</p>
        </div>
    );
}