import { fileNameFromUrl } from './upload';
import type { UploadImage } from './types';

function pickFile(accept: string): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.onchange = () => resolve(input.files?.[0] ?? null);
    input.oncancel = () => resolve(null);
    input.click();
  });
}

// Toolbar / slash handlers `uploadVideo` and `uploadFile`: pick a file, upload it, insert the result.
export function createMediaHandlers(uploaders: { video?: UploadImage; file?: UploadImage }) {
  const make = (accept: string, upload: UploadImage, node: (src: string, name: string) => any) => ({
    canExecute: () => true,
    execute: (ed: any) => ({
      run: () => {
        pickFile(accept).then(async (file) => {
          if (!file) {
            return;
          }

          try {
            const src = await upload(file);
            ed.chain().focus().insertContent(node(src, file.name)).run();
          } catch (e) {
            // the uploader already reported the error
          }
        });

        return true;
      },
    }),
    isActive: () => false,
    isDisabled: undefined,
  });

  return {
    ...(uploaders.video ? {
      uploadVideo: make('video/*', uploaders.video, (src) => ({
        type: 'videoEmbed', attrs: { src, type: 'video', title: fileNameFromUrl(src) },
      })),
    } : {}),
    ...(uploaders.file ? {
      uploadFile: make('*/*', uploaders.file, (src, name) => ({
        type: 'text', text: name, marks: [{ type: 'link', attrs: { href: src } }],
      })),
    } : {}),
  };
}
