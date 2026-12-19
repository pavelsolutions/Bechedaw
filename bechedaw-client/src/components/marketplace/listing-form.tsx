"use client";

import { FormEvent, useState } from "react";
import { apiJson } from "@/lib/api-client";
import type { Category, Listing } from "@/lib/types";
import { SectionCard } from "@/components/marketplace/dashboard-ui";
import { toast } from "@/components/ui/toast";

const conditions = [
  { value: "new", label: "New" },
  { value: "like-new", label: "Like new" },
  { value: "used", label: "Used" },
  { value: "refurbished", label: "Refurbished" },
];

const locations = ["Dhaka", "Chattogram", "Sylhet", "Rajshahi", "Khulna"];

type ListingFormProps = {
  categories: Category[];
  listing?: Listing;
  onSaved: () => Promise<void> | void;
};

export function ListingForm({ categories, listing, onSaved }: ListingFormProps) {
  const editing = Boolean(listing);
  const [title, setTitle] = useState(listing?.title || "");
  const [description, setDescription] = useState(listing?.description || "");
  const [categoryId, setCategoryId] = useState(
    listing?.categoryId ? String(listing.categoryId) : "",
  );
  const [condition, setCondition] = useState(listing?.condition || "used");
  const [price, setPrice] = useState(listing ? String(listing.price) : "");
  const [location, setLocation] = useState(listing?.location || "Dhaka");
  const [image, setImage] = useState(listing?.images?.[0] || "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const categoryOptions: Category[] = [...categories];
  if (
    editing &&
    listing?.categoryId &&
    !categoryOptions.some((category) => category._id === String(listing.categoryId))
  ) {
    categoryOptions.push({
      _id: String(listing.categoryId),
      name: "Current category",
    });
  }

  const locationOptions = locations.includes(location)
    ? locations
    : [location, ...locations].filter(Boolean);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");
    setError("");

    const trimmedTitle = title.trim();
    const trimmedDescription = description.trim();
    const trimmedImage = image.trim();

    if (trimmedTitle.length < 3) {
      setError("Title must be at least 3 characters.");
      toast.add({
        title: "Check the listing title",
        description: "Title must be at least 3 characters.",
        type: "warning",
      });
      return;
    }
    if (!trimmedDescription) {
      setError("Description is required.");
      toast.add({
        title: "Description required",
        description: "Please add a description for your listing.",
        type: "warning",
      });
      return;
    }
    if (!categoryId) {
      setError("Please choose a category.");
      toast.add({
        title: "Category required",
        description: "Please choose a category for your listing.",
        type: "warning",
      });
      return;
    }
    if (!/^https:\/\//i.test(trimmedImage)) {
      setError("Image URL must be a public https:// link.");
      toast.add({
        title: "Invalid image URL",
        description: "Image URL must be a public https:// link.",
        type: "warning",
      });
      return;
    }
    try {
      const parsed = new URL(trimmedImage);
      if (parsed.protocol !== "https:") throw new Error("Invalid protocol");
    } catch {
      setError("Image URL must be a valid https:// link.");
      toast.add({
        title: "Invalid image URL",
        description: "Image URL must be a valid https:// link.",
        type: "warning",
      });
      return;
    }

    const priceNumber = Number(price);
    if (
      !Number.isFinite(priceNumber) ||
      !Number.isInteger(priceNumber) ||
      priceNumber <= 0
    ) {
      setError("Please enter a valid price in whole taka.");
      toast.add({
        title: "Invalid price",
        description: "Please enter a valid price in whole taka.",
        type: "warning",
      });
      return;
    }

    setSaving(true);
    const payload = {
      title: trimmedTitle,
      description: trimmedDescription,
      images: [trimmedImage],
      price: priceNumber,
      categoryId,
      condition,
      location,
    };
    const result = await apiJson<Listing>(
      editing && listing ? `/listings/${listing._id}` : "/listings",
      {
        method: editing ? "PATCH" : "POST",
        body: JSON.stringify(payload),
      },
    );
    setSaving(false);

    if (!result.ok) {
      const errorMessage = result.error || "Listing could not be saved.";
      setError(errorMessage);
      toast.add({
        title: editing ? "Listing not updated" : "Listing not submitted",
        description: errorMessage,
        type: "error",
      });
      return;
    }

    await onSaved();

    if (editing) {
      setMessage("Listing updated successfully.");
      toast.add({
        title: "Listing updated",
        description: "Your changes have been saved.",
        type: "success",
      });
      return;
    }

    setMessage("Listing submitted for approval.");
    toast.add({
      title: "Listing submitted",
      description: "We'll notify you once it's approved.",
      type: "success",
    });
    setTitle("");
    setDescription("");
    setCategoryId("");
    setCondition("used");
    setPrice("");
    setLocation("Dhaka");
    setImage("");
  };

  return (
    <SectionCard title={editing ? "Edit listing" : "Create a listing"}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <label>
          <span className="label">Title</span>
          <input
            required
            minLength={3}
            maxLength={120}
            className="field"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="What are you selling?"
          />
        </label>
        <label>
          <span className="label">Description</span>
          <textarea
            required
            rows={5}
            maxLength={5000}
            className="field"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Share the details, condition, and story of this item."
          />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            <span className="label">Category</span>
            <select
              required
              className="field"
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value)}
            >
              <option value="">Choose category</option>
              {categoryOptions.map((category) => (
                <option key={category._id} value={category._id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="label">Condition</span>
            <select
              className="field"
              value={condition}
              onChange={(event) => setCondition(event.target.value)}
            >
              {conditions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="label">Price (৳)</span>
            <input
              required
              type="number"
              min="1"
              step="1"
              className="field"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              placeholder="e.g. 4500"
            />
          </label>
          <label>
            <span className="label">Location</span>
            <select
              className="field"
              value={location}
              onChange={(event) => setLocation(event.target.value)}
            >
              {locationOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label>
          <span className="label">Image URL</span>
          <input
            required
            type="url"
            className="field"
            value={image}
            onChange={(event) => setImage(event.target.value)}
            placeholder="https://..."
          />
          <span className="mt-1 block text-xs text-muted-foreground">
            Use a public https:// image link for your listing photo.
          </span>
        </label>

        {categories.length === 0 && !editing ? (
          <p className="rounded-lg bg-secondary px-3 py-2 text-sm text-muted-foreground">
            No active categories are available yet. Please ask an admin to add
            a category before creating a listing.
          </p>
        ) : null}
        {error ? (
          <p
            role="alert"
            className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            {error}
          </p>
        ) : null}
        {message ? <p className="text-sm text-primary">{message}</p> : null}

        <button
          type="submit"
          disabled={saving || (categories.length === 0 && !editing)}
          className="btn-primary self-start"
        >
          {saving
            ? "Saving..."
            : editing
              ? "Save changes"
              : "Submit for review"}
        </button>
      </form>
    </SectionCard>
  );
}
