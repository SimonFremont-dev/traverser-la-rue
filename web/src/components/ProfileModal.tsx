import { useState } from "react";

export function ProfileModal({
  open,
  onClose,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  onCreate: (name: string, email: string) => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  if (!open) {
    return null;
  }

  const submit = () => {
    onCreate(name.trim(), email.trim());
    setName("");
    setEmail("");
  };

  return (
    <div className="modal">
      <div className="modal-content">
        <h2>Create New Profile</h2>
        <div className="input-group">
          <label htmlFor="new-profile-name">Your Name:</label>
          <input
            type="text"
            id="new-profile-name"
            placeholder="John Doe"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="input-group">
          <label htmlFor="new-profile-email">Email:</label>
          <input
            type="email"
            id="new-profile-email"
            placeholder="john@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="btn-group">
          <button onClick={submit} className="btn btn-success">
            Create Profile
          </button>
          <button onClick={onClose} className="btn btn-secondary">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
