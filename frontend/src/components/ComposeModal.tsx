
import { useState, useEffect } from "react";

import type {
    FormEvent,
    ChangeEvent,
    KeyboardEvent
} from "react";

import {
    ArrowLeft,
    Upload,
    Clock,
    X,
    CalendarDays
} from "lucide-react";

import toast from "react-hot-toast";

import {
    getSenders,
    scheduleEmails
} from "../services/emailService";

import { parseEmails } from "../utils/parseEmails";

import type { Sender } from "../types";

interface ComposeModalProps {
    onClose: () => void;
    onSuccess: () => void;
}

export default function ComposeModal({
    onClose,
    onSuccess
}: ComposeModalProps) {

    const [senders, setSenders] = useState<Sender[]>([]);
    const [senderId, setSenderId] = useState("");

    const [recipients, setRecipients] = useState<string[]>([]);
    const [recipientInput, setRecipientInput] = useState("");

    const [subject, setSubject] = useState("");
    const [body, setBody] = useState("");

    const [startTime, setStartTime] = useState("");
    const [delay, setDelay] = useState(2);
    const [hourlyLimit, setHourlyLimit] = useState(100);

    const [fileName, setFileName] = useState("");

    const [submitting, setSubmitting] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [loadingSenders, setLoadingSenders] = useState(true);

    const [showSchedule, setShowSchedule] = useState(false);

    useEffect(() => {

        let cancelled = false;

        async function loadSenders() {

            try {

                const response = await getSenders();

                if (!cancelled) {

                    setSenders(response.senders);

                    if (response.senders.length > 0) {
                        setSenderId(response.senders[0].id);
                    }
                }

            } catch {

                if (!cancelled) {
                    toast.error("Failed to load senders");
                }

            } finally {

                if (!cancelled) {
                    setLoadingSenders(false);
                }
            }
        }

        void loadSenders();

        return () => {
            cancelled = true;
        };

    }, []);


    function isValidEmail(email: string) {

        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    }


    function addRecipients() {

        const newEmails = recipientInput
            .split(/[\s,;]+/)
            .map(email => email.trim())
            .filter(email => email.length > 0);

        if (newEmails.length === 0) {
            return true;
        }

        if (!newEmails.every(isValidEmail)) {

            toast.error("Please enter valid email addresses");
            return false;
        }

        const combinedEmails = [
            ...new Set([...recipients, ...newEmails])
        ];

        if (combinedEmails.length > 10000) {

            toast.error("Maximum 10000 recipients allowed");
            return false;
        }

        setRecipients(combinedEmails);
        setRecipientInput("");

        return true;
    }


    function handleRecipientKeyDown(
        event: KeyboardEvent<HTMLInputElement>
    ) {

        if (
            event.key === "Enter" ||
            event.key === "," ||
            event.key === ";"
        ) {

            event.preventDefault();
            addRecipients();
        }
    }


    function removeRecipient(email: string) {

        setRecipients(previous =>
            previous.filter(recipient => recipient !== email)
        );
    }


    async function handleFileUpload(
        event: ChangeEvent<HTMLInputElement>
    ) {

        const file = event.target.files?.[0];

        if (!file) {
            return;
        }

        const extension =
            file.name.split(".").pop()?.toLowerCase();

        if (extension !== "csv" && extension !== "txt") {

            toast.error("Please upload a CSV or TXT file");
            event.target.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {

            toast.error("File size must be below 5 MB");
            event.target.value = "";
            return;
        }

        setUploading(true);

        try {

            const content = await file.text();

            const uploadedEmails = parseEmails(content)
                .filter(isValidEmail);

            if (uploadedEmails.length === 0) {

                toast.error("No valid email addresses found");
                return;
            }

            const combinedEmails = [
                ...new Set([
                    ...recipients,
                    ...uploadedEmails
                ])
            ];

            if (combinedEmails.length > 10000) {

                toast.error("Maximum 10000 recipients allowed");
                return;
            }

            setRecipients(combinedEmails);
            setFileName(file.name);

            toast.success(
                `${uploadedEmails.length} unique emails found`
            );

        } catch {

            toast.error("Failed to read file");

        } finally {

            setUploading(false);
            event.target.value = "";
        }
    }


    function selectTomorrow(hour: number) {

        const tomorrow = new Date();

        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(hour, 0, 0, 0);

        const year = tomorrow.getFullYear();

        const month = String(
            tomorrow.getMonth() + 1
        ).padStart(2, "0");

        const day = String(
            tomorrow.getDate()
        ).padStart(2, "0");

        const hours = String(
            tomorrow.getHours()
        ).padStart(2, "0");

        const minutes = String(
            tomorrow.getMinutes()
        ).padStart(2, "0");

        setStartTime(
            `${year}-${month}-${day}T${hours}:${minutes}`
        );
    }


    function openSchedule(event: FormEvent) {

        event.preventDefault();

        if (submitting || uploading) {
            return;
        }

        if (!senderId) {

            toast.error("Please select a sender");
            return;
        }

        if (!addRecipients()) {
            return;
        }

        if (
            recipients.length === 0 &&
            !recipientInput.trim()
        ) {

            toast.error("Please enter recipients");
            return;
        }

        if (!subject.trim() || !body.trim()) {

            toast.error("Please enter subject and email body");
            return;
        }

        if (
            !Number.isInteger(delay) ||
            delay < 0 ||
            delay > 3600
        ) {

            toast.error("Delay must be between 0 and 3600 seconds");
            return;
        }

        if (
            !Number.isInteger(hourlyLimit) ||
            hourlyLimit < 1 ||
            hourlyLimit > 100
        ) {

            toast.error("Hourly limit must be between 1 and 100");
            return;
        }

        setShowSchedule(true);
    }


    async function handleSchedule() {

        if (submitting || uploading) {
            return;
        }

        if (!senderId || recipients.length === 0) {

            toast.error("Sender and recipients are required");
            return;
        }

        if (!subject.trim() || !body.trim()) {

            toast.error("Subject and email body are required");
            return;
        }

        if (
            !startTime ||
            !Number.isFinite(new Date(startTime).getTime()) ||
            new Date(startTime).getTime() <= Date.now()
        ) {

            toast.error("Select a future date and time");
            return;
        }

        setSubmitting(true);

        try {

            const response = await scheduleEmails({

                senderId,
                recipients,
                subject: subject.trim(),
                body: body.trim(),
                startTime: new Date(startTime).toISOString(),
                delayMs: delay * 1000,
                hourlyLimit

            });

            toast.success(
                `${response.scheduledCount} emails scheduled successfully`
            );

            setShowSchedule(false);
            onSuccess();

        } catch {

            toast.error("Failed to schedule emails");

        } finally {

            setSubmitting(false);
        }
    }


    return (

        <div className="compose-page">

            <form
                className="compose-page-form"
                onSubmit={openSchedule}
            >

                <header className="compose-page-header">

                    <div className="compose-heading">

                        <button
                            type="button"
                            className="back-button"
                            onClick={onClose}
                            disabled={submitting || uploading}
                            aria-label="Back to dashboard"
                        >
                            <ArrowLeft size={20} />
                        </button>

                        <h2>Compose New Email</h2>

                    </div>

                    <button
                        type="submit"
                        className="send-later-button"
                        disabled={
                            submitting ||
                            uploading ||
                            loadingSenders ||
                            senders.length === 0
                        }
                    >
                        <Clock size={16} />
                        Send Later
                    </button>

                </header>

                <div className="compose-page-content">

                    <div className="compose-line">

                        <label htmlFor="sender">From</label>

                        <select
                            id="sender"
                            value={senderId}
                            onChange={event =>
                                setSenderId(event.target.value)
                            }
                            disabled={loadingSenders || submitting}
                            required
                        >

                            <option value="">
                                {loadingSenders
                                    ? "Loading senders..."
                                    : "Select sender"}
                            </option>

                            {senders.map(sender => (

                                <option
                                    key={sender.id}
                                    value={sender.id}
                                >
                                    {sender.name} ({sender.email})
                                </option>

                            ))}

                        </select>

                    </div>

                    <div className="compose-line recipients-line">

                        <label htmlFor="recipients">To</label>

                        <div className="recipient-input-area">

                            <div className="recipient-chip-container">

                                {recipients.map(email => (

                                    <span
                                        className="recipient-chip"
                                        key={email}
                                    >

                                        <span>{email}</span>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                removeRecipient(email)
                                            }
                                            disabled={
                                                submitting || uploading
                                            }
                                            aria-label={`Remove ${email}`}
                                        >
                                            <X size={12} />
                                        </button>

                                    </span>

                                ))}

                                <input
                                    id="recipients"
                                    className="recipient-chip-input"
                                    type="text"
                                    placeholder="recipient@example.com"
                                    value={recipientInput}
                                    onChange={event =>
                                        setRecipientInput(
                                            event.target.value
                                        )
                                    }
                                    onKeyDown={handleRecipientKeyDown}
                                    disabled={submitting || uploading}
                                />

                                {recipientInput.trim() && (

                                    <button
                                        type="button"
                                        className="add-recipient-button"
                                        onClick={addRecipients}
                                        disabled={submitting || uploading}
                                    >
                                        Add
                                    </button>

                                )}

                            </div>

                            <div className="recipient-information">

                                <span className="recipient-count">
                                    {recipients.length} recipients
                                </span>

                                {fileName && (

                                    <span className="uploaded-file">
                                        {fileName}
                                    </span>

                                )}

                            </div>

                        </div>

                        <label className="upload-list-button">

                            <Upload size={15} />

                            {uploading
                                ? "Uploading..."
                                : "Upload List"}

                            <input
                                type="file"
                                accept=".csv,.txt"
                                onChange={handleFileUpload}
                                disabled={submitting || uploading}
                                className="file-input-hidden"
                                aria-label="Upload recipient list"
                            />

                        </label>

                    </div>

                    <div className="compose-line">

                        <label htmlFor="subject">Subject</label>

                        <input
                            id="subject"
                            type="text"
                            placeholder="Subject"
                            value={subject}
                            onChange={event =>
                                setSubject(event.target.value)
                            }
                            maxLength={500}
                            disabled={submitting}
                            required
                        />

                    </div>

                    <div className="compose-settings">

                        <div className="compose-setting">

                            <label htmlFor="delay">
                                Delay between 2 emails (seconds)
                            </label>

                            <input
                                id="delay"
                                type="number"
                                min={0}
                                max={3600}
                                step={1}
                                value={delay}
                                onChange={event =>
                                    setDelay(Number(event.target.value))
                                }
                                disabled={submitting}
                                required
                            />

                        </div>

                        <div className="compose-setting">

                            <label htmlFor="hourlyLimit">
                                Hourly Limit
                            </label>

                            <input
                                id="hourlyLimit"
                                type="number"
                                min={1}
                                max={100}
                                step={1}
                                value={hourlyLimit}
                                onChange={event =>
                                    setHourlyLimit(
                                        Number(event.target.value)
                                    )
                                }
                                disabled={submitting}
                                required
                            />

                        </div>

                    </div>

                    <div className="compose-editor">

                        <textarea
                            aria-label="Email body"
                            placeholder="Type your email here..."
                            value={body}
                            onChange={event =>
                                setBody(event.target.value)
                            }
                            maxLength={100000}
                            disabled={submitting}
                            required
                        />

                    </div>

                </div>

            </form>

            {showSchedule && (

                <div className="schedule-popup-overlay">

                    <section
                        className="schedule-popup"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="schedule-title"
                    >

                        <div className="schedule-popup-header">

                            <h3 id="schedule-title">
                                Send Later
                            </h3>

                            <button
                                type="button"
                                className="close-button"
                                onClick={() => setShowSchedule(false)}
                                disabled={submitting}
                                aria-label="Close scheduling popup"
                            >
                                <X size={17} />
                            </button>

                        </div>

                        <div className="schedule-date-field">

                            <label htmlFor="startTime">

                                <CalendarDays size={15} />
                                Pick date & time

                            </label>

                            <input
                                id="startTime"
                                type="datetime-local"
                                value={startTime}
                                onChange={event =>
                                    setStartTime(event.target.value)
                                }
                                disabled={submitting}
                            />

                        </div>

                        <div className="quick-schedule-options">

                            <button
                                type="button"
                                onClick={() => selectTomorrow(9)}
                                disabled={submitting}
                            >
                                Tomorrow
                                <span>9:00 AM</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => selectTomorrow(10)}
                                disabled={submitting}
                            >
                                Tomorrow, 10:00 AM
                            </button>

                            <button
                                type="button"
                                onClick={() => selectTomorrow(11)}
                                disabled={submitting}
                            >
                                Tomorrow, 11:00 AM
                            </button>

                            <button
                                type="button"
                                onClick={() => selectTomorrow(15)}
                                disabled={submitting}
                            >
                                Tomorrow, 3:00 PM
                            </button>

                        </div>

                        <div className="schedule-popup-footer">

                            <button
                                type="button"
                                className="popup-cancel-button"
                                onClick={() => setShowSchedule(false)}
                                disabled={submitting}
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                className="popup-done-button"
                                onClick={handleSchedule}
                                disabled={submitting || !startTime}
                            >
                                {submitting
                                    ? "Scheduling..."
                                    : "Done"}
                            </button>

                        </div>

                    </section>

                </div>

            )}

        </div>

    );
}
