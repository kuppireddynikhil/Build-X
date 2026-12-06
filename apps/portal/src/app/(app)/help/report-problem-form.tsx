"use client";

import { Button } from "@buildx/ui/components/button";
import { FormField } from "@buildx/ui/components/form-field";
import { Input, Textarea } from "@buildx/ui/components/input";
import { Label } from "@buildx/ui/components/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@buildx/ui/components/select";
import { toast } from "@buildx/ui/components/sonner";
import { Paperclip, Send, Trash2 } from "lucide-react";
import * as React from "react";
import { SUPPORT_CATEGORIES, type NewSupportRequest, type SupportCategory } from "./support-data";

type FieldName = "title" | "category" | "description" | "attachment";
type FieldErrors = Partial<Record<FieldName, string>>;

export function ReportProblemForm({
  onSubmit,
}: {
  onSubmit: (request: NewSupportRequest) => void;
}) {
  const [title, setTitle] = React.useState("");
  const [category, setCategory] = React.useState<SupportCategory | "">("");
  const [description, setDescription] = React.useState("");
  const [attachment, setAttachment] = React.useState<File | null>(null);
  const [errors, setErrors] = React.useState<FieldErrors>({});
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  function clearError(field: FieldName) {
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors: FieldErrors = {};
    const trimmedTitle = title.trim();
    const trimmedDescription = description.trim();
    if (!trimmedTitle) nextErrors.title = "Enter a title for your issue.";
    if (!category) nextErrors.category = "Choose an issue category.";
    if (!trimmedDescription) nextErrors.description = "Describe the problem you are facing.";
    if (attachment && !attachment.type.startsWith("image/")) {
      nextErrors.attachment = "Choose an image or screenshot.";
    }

    if (Object.keys(nextErrors).length > 0 || !category) {
      setErrors(nextErrors);
      return;
    }

    onSubmit({
      title: trimmedTitle,
      category,
      description: trimmedDescription,
      attachment: attachment ?? undefined,
    });
    toast.success("Support request submitted.");
    setTitle("");
    setCategory("");
    setDescription("");
    setAttachment(null);
    setErrors({});
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function handleAttachmentChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    setAttachment(file);
    clearError("attachment");
    if (file && !file.type.startsWith("image/")) {
      setErrors((current) => ({ ...current, attachment: "Choose an image or screenshot." }));
    }
  }

  function removeAttachment() {
    setAttachment(null);
    clearError("attachment");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  return (
    <form className="grid gap-5" noValidate onSubmit={handleSubmit}>
      <FormField id="issue-title" label="Issue Title" error={errors.title}>
        <Input
          required
          value={title}
          onChange={(event) => {
            setTitle(event.target.value);
            clearError("title");
          }}
          placeholder="Enter a short title for your issue."
        />
      </FormField>

      <div className="grid gap-2">
        <Label htmlFor="issue-category">Issue Category</Label>
        <Select
          value={category}
          onValueChange={(value) => {
            const selectedCategory = SUPPORT_CATEGORIES.find((item) => item === value);
            if (selectedCategory) {
              setCategory(selectedCategory);
              clearError("category");
            }
          }}
        >
          <SelectTrigger
            id="issue-category"
            aria-invalid={Boolean(errors.category)}
            aria-describedby={errors.category ? "issue-category-error" : undefined}
          >
            <SelectValue placeholder="Select a category" />
          </SelectTrigger>
          <SelectContent>
            {SUPPORT_CATEGORIES.map((item) => (
              <SelectItem key={item} value={item}>
                {item}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors.category ? (
          <p id="issue-category-error" role="alert" className="text-danger text-xs font-medium">
            {errors.category}
          </p>
        ) : null}
      </div>

      <FormField id="problem-description" label="Problem Description" error={errors.description}>
        <Textarea
          required
          rows={5}
          value={description}
          onChange={(event) => {
            setDescription(event.target.value);
            clearError("description");
          }}
          placeholder="Describe the problem you are facing..."
        />
      </FormField>

      <div className="grid gap-2">
        <Label htmlFor="support-attachment">Attachment (Optional)</Label>
        <Input
          ref={fileInputRef}
          id="support-attachment"
          type="file"
          accept="image/*"
          aria-invalid={Boolean(errors.attachment)}
          aria-describedby={errors.attachment ? "support-attachment-error" : undefined}
          onChange={handleAttachmentChange}
        />
        {errors.attachment ? (
          <p id="support-attachment-error" role="alert" className="text-danger text-xs font-medium">
            {errors.attachment}
          </p>
        ) : null}
        {attachment ? (
          <div className="bg-muted/60 flex min-w-0 items-center justify-between gap-3 rounded-md border px-3 py-2">
            <span className="flex min-w-0 items-center gap-2 text-sm">
              <Paperclip className="text-muted-foreground size-4 shrink-0" aria-hidden />
              <span className="truncate">{attachment.name}</span>
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="shrink-0"
              onClick={removeAttachment}
              aria-label="Remove attachment"
            >
              <Trash2 className="size-4" aria-hidden />
              Remove
            </Button>
          </div>
        ) : null}
      </div>

      <div className="flex justify-end">
        <Button type="submit" className="w-full sm:w-auto">
          <Send className="size-4" aria-hidden />
          Submit Request
        </Button>
      </div>
    </form>
  );
}
