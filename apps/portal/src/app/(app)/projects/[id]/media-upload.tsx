"use client";

import { FileUploader } from "@buildx/ui/blocks/file-uploader";
import type { PresignResult } from "@buildx/ui/blocks/file-uploader";
import { Card, CardContent, CardHeader, CardTitle } from "@buildx/ui/components/card";
import { toast } from "@buildx/ui/components/sonner";
import { useAction } from "next-safe-action/hooks";
import { useState } from "react";
import { firstError } from "@/lib/action-errors";
import { addProjectMediaAction, presignUploadAction } from "@/lib/actions/uploads";

export function MediaUpload({ projectId }: { projectId: string }) {
  const [nextPosition, setNextPosition] = useState(1);

  const presign = useAction(presignUploadAction);
  const saveMedia = useAction(addProjectMediaAction);

  async function getUploadUrl(
    file: { name: string; type: string; size: number },
    kind: "projectImage" | "projectVideo",
  ): Promise<PresignResult> {
    const result = await presign.executeAsync({
      kind,
      name: file.name,
      type: file.type,
      size: file.size,
    });

    if (!result?.data) {
      throw new Error(firstError(result) ?? "Upload preparation failed.");
    }

    return result.data;
  }

  async function saveUploadedFile(
    result: PresignResult & { file: File },
    kind: "image" | "video",
    position: number,
  ) {
    if (!result.publicUrl) {
      toast.error("Public URL is missing.");
      return;
    }

    const response = await saveMedia.executeAsync({
      projectId,
      kind,
      key: result.key,
      url: result.publicUrl,
      alt: result.file.name,
      position,
    });

    if (response?.data) {
      toast.success("File uploaded successfully!");
      if (kind === "image") {
        setNextPosition((current) => Math.max(current, position + 1));
      }
    } else {
      toast.error(firstError(response) ?? "Could not save uploaded file.");
    }
  }

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Cover Image</CardTitle>
        </CardHeader>
        <CardContent>
          <FileUploader
            accept={["image/jpeg", "image/png", "image/webp", "image/avif"]}
            maxBytes={8 * 1024 * 1024}
            label="Upload project cover image"
            presign={(file) => getUploadUrl(file, "projectImage")}
            onUploaded={(result) => saveUploadedFile(result, "image", 0)}
          />
          <p className="text-muted-foreground mt-2 text-xs">
            The cover image is saved at position 0.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Gallery Images</CardTitle>
        </CardHeader>
        <CardContent>
          <FileUploader
            accept={["image/jpeg", "image/png", "image/webp", "image/avif"]}
            maxBytes={8 * 1024 * 1024}
            label="Upload a gallery image"
            presign={(file) => getUploadUrl(file, "projectImage")}
            onUploaded={(result) => saveUploadedFile(result, "image", nextPosition)}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Project Video</CardTitle>
        </CardHeader>
        <CardContent>
          <FileUploader
            accept={["video/mp4", "video/webm"]}
            maxBytes={100 * 1024 * 1024}
            label="Upload project video"
            presign={(file) => getUploadUrl(file, "projectVideo")}
            onUploaded={(result) => saveUploadedFile(result, "video", 0)}
          />
        </CardContent>
      </Card>
    </div>
  );
}
