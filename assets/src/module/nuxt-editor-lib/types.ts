/**
 * How to customize a toolbar:
 * - `false`: hide it.
 * - array: replace the default items.
 * - function: receive the default items and return the new ones (add / remove / reorder).
 * Items are Nuxt UI `UEditorToolbar` items (`kind`, `onClick`, `slot`...), so functions are only
 * available from JS; PHP can only pass plain-data arrays or `false` (it is JSON).
 */
export type NuxtEditorToolbarOverride =
  | false
  | any[]
  | ((defaults: any[], ctx: { editor: any; options: NuxtEditorOptions }) => any[] | void);

export const AI_ACTIONS = ['fix', 'extend', 'reduce', 'simplify', 'continue', 'summarize', 'translate'] as const;

export type NuxtEditorAiAction = (typeof AI_ACTIONS)[number];

export interface NuxtEditorToolbars {
  /** Fixed toolbar above the editor. */
  fixed?: NuxtEditorToolbarOverride;
  /** Floating toolbar on text selection. */
  textBubble?: NuxtEditorToolbarOverride;
  /** Floating toolbar on an empty line: a "+" button (opens the "/" menu) and quick inserts. */
  videoBubble?: NuxtEditorToolbarOverride;
  /** Floating toolbar of a selected image. */
  imageBubble?: NuxtEditorToolbarOverride;
  /** The "/" slash menu (grouped items). */
  slash?: NuxtEditorToolbarOverride;
  /** The drag handle's block menu. */
  blockMenu?: NuxtEditorToolbarOverride;
}

/** Shared TipTap classes, so external extensions don't bundle a second copy of TipTap. */
export interface NuxtEditorExtensionContext {
  tiptap: { Node: any; Extension: any; Mark?: any; mergeAttributes: any; Plugin: any; PluginKey: any; Decoration: any; DecorationSet: any };
  options: NuxtEditorOptions;
  uploadImage: UploadImage;
  uploadVideo?: UploadImage;
  uploadFile?: UploadImage;
}

export interface NuxtEditorOptions {
  toolbars?: NuxtEditorToolbars;
  props?: Record<string, any>;
  format?: 'html' | 'markdown' | 'json';
  locale?: string;
  readonly?: boolean;
  imageUploadUrl?: string;
  /** Upload endpoint of videos. Enables the "Upload video" toolbar/slash items and video paste/drop. */
  videoUploadUrl?: string;
  /** Upload endpoint of other files. Enables the "Upload file" items; dropped files become links. */
  fileUploadUrl?: string;
  /**
   * JS only. Append TipTap extensions (array), or return the final list from the defaults (function).
   */
  extensions?: any[] | ((defaults: any[], context: NuxtEditorExtensionContext) => any[]);
  /**
   * JS only. Custom Nuxt UI editor handlers (`kind` => handler), merged over the built-in ones.
   */
  handlers?: Record<string, any> | ((defaults: Record<string, any>, context: NuxtEditorExtensionContext) => Record<string, any>);
  /** Endpoint of the AI completion API. Enables ghost text, "Improve" bubble menu and "Continue writing" slash item. */
  aiCompleteUrl?: string;
  /** Extra CSS texts injected into the editor's shadow root (e.g. an icon font). `@font-face` is hoisted to the document. */
  extraStyles?: string[];
  /** Extra stylesheet URLs loaded into the editor's shadow root (e.g. FontAwesome). Also loaded in the document for fonts. */
  extraStylesheets?: string[];
  /** Target languages of the AI "Translate" action. */
  aiLanguages?: string[];
  /** Actions of the AI "Improve" menu, in display order. Default: all of them. */
  aiActions?: (NuxtEditorAiAction | { action: NuxtEditorAiAction; label?: string; icon?: string })[];
  captionSyncAttrs?: string[];
  captionFigure?: boolean;
  imageFetchUrl?: string;
  imageOwnHosts?: string[];
  codeBlockLanguages?: Record<string, string>;
  codeBlockAliases?: Record<string, string>;
  /** Palette of the table Colors menu (label => CSS color). Replaces the built-in palette. */
  tableColors?: Record<string, string>;
  /** Class(es) set on every table. Default `table table-bordered`; empty string: none. */
  tableClass?: string;
  /** Height of the content area (number = px, or any CSS length). Content scrolls inside it. Default `400px`. */
  height?: string | number;
  /** Grow with the content instead of scrolling: `height` becomes the minimum height. */
  autoHeight?: boolean;
  /** Only with `autoHeight`: the height at which the content starts to scroll. */
  maxHeight?: string | number;
  unicorn?: { stack_name?: string };
  [key: string]: any;
}

export type UploadImage = (file: File) => Promise<string>;
