"use client";

import { FormEvent, useState } from "react";
import { toast } from "@/components/ui/toast";

export default function ContactPage() {
  const [sent, setSent] = useState(false);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSent(true);
    toast.add({
      title: "Message sent",
      description: "Thanks for getting in touch. We’ll get back to you soon.",
      type: "success",
    });
  };

  return (
    <main className="container-main max-w-3xl py-16">
      <div className="section-kicker">THE BECHEDAW COMMUNITY</div>
      <h1 className="mt-3 text-4xl font-extrabold tracking-tight">
        We’d love to hear from you.
      </h1>
      <p className="mt-4 leading-7 text-muted-foreground">
        Have a question or a little feedback? Drop us a note.
      </p>
      <form onSubmit={submit} className="mt-8 flex flex-col gap-4">
        <label>
          <span className="label">Name</span>
          <input required className="field" />
        </label>
        <label>
          <span className="label">Email</span>
          <input required type="email" className="field" />
        </label>
        <label>
          <span className="label">Message</span>
          <textarea required className="field" rows={5} />
        </label>
        <button type="submit" className="btn-primary self-start">
          Send message
        </button>
        {sent ? (
          <p className="text-primary">
            Thanks for getting in touch. We’ll get back to you soon.
          </p>
        ) : null}
      </form>
    </main>
  );
}
