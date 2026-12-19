"use client";

import { FormEvent, useEffect, useState } from "react";
import { apiJson } from "@/lib/api-client";
import { toast } from "@/components/ui/toast";

type Profile = {
  name?: string;
  email?: string;
  phone?: string;
  address?: string;
  profileImage?: string | null;
  image?: string | null;
};

export function ProfileForm({ onSaved }: { onSaved?: () => void }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [image, setImage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    apiJson<Profile>("/users/me").then((result) => {
      if (cancelled) return;
      if (result.ok && result.data) {
        setName(result.data.name || "");
        setPhone(result.data.phone || "");
        setAddress(result.data.address || "");
        setImage(result.data.profileImage || result.data.image || "");
      } else {
        const message = result.error || "Could not load your profile.";
        setError(message);
        toast.add({
          title: "Profile not loaded",
          description: message,
          type: "error",
        });
      }
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");
    setError("");
    setSaving(true);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Name is required.");
      toast.add({
        title: "Name required",
        description: "Please enter your name before saving.",
        type: "warning",
      });
      setSaving(false);
      return;
    }

    const payload: Record<string, string> = {
      name: trimmedName,
      phone: phone.trim(),
      address: address.trim(),
    };
    if (image.trim()) payload.profileImage = image.trim();

    const result = await apiJson("/users/me/profile", {
      method: "PATCH",
      body: JSON.stringify(payload),
    });

    setSaving(false);
    if (!result.ok) {
      const message = result.error || "Profile could not be updated.";
      setError(message);
      toast.add({
        title: "Profile not updated",
        description: message,
        type: "error",
      });
      return;
    }
    setMessage("Profile updated successfully.");
    toast.add({
      title: "Profile updated",
      description: "Your profile details have been saved.",
      type: "success",
    });
    onSaved?.();
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-3">
        {[1, 2, 3, 4].map((item) => (
          <div key={item} className="h-12 animate-pulse rounded-lg bg-muted" />
        ))}
      </div>
    );
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-4">
      <label>
        <span className="label">Name</span>
        <input
          required
          maxLength={100}
          className="field"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Your name"
        />
      </label>
      <label>
        <span className="label">Phone</span>
        <input
          className="field"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          placeholder="+880 1XXX XXXXXX"
        />
      </label>
      <label>
        <span className="label">Address</span>
        <textarea
          rows={3}
          maxLength={300}
          className="field"
          value={address}
          onChange={(event) => setAddress(event.target.value)}
          placeholder="Your delivery address"
        />
      </label>
      <label>
        <span className="label">Image URL</span>
        <input
          type="url"
          className="field"
          value={image}
          onChange={(event) => setImage(event.target.value)}
          placeholder="https://..."
        />
        <span className="mt-1 block text-xs text-muted-foreground">
          Optional public https:// image link for your profile photo.
        </span>
      </label>

      {error ? (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {message ? <p className="text-sm text-primary">{message}</p> : null}

      <button type="submit" disabled={saving} className="btn-primary self-start">
        {saving ? "Saving..." : "Save changes"}
      </button>
    </form>
  );
}
