import { mergeAttributes, Node } from '@tiptap/core'
import { NodeViewWrapper, type ReactNodeViewProps, ReactNodeViewRenderer } from '@tiptap/react'
import { readImageLine, writeImageLine } from '@tracker/contract'

const keepAttribute = (name: string, dataName: string) => ({
  default: null,
  parseHTML: (element: HTMLElement) => element.getAttribute(dataName),
  renderHTML: (attributes: Record<string, unknown>) => ({ [dataName]: attributes[name] }),
})

export const ImageBlock = Node.create({
  name: 'imageBlock',
  group: 'block',
  atom: true,
  draggable: true,
  addAttributes: () => ({
    imageId: keepAttribute('imageId', 'data-image-id'),
    width: keepAttribute('width', 'data-width'),
    height: keepAttribute('height', 'data-height'),
    caption: keepAttribute('caption', 'data-caption'),
  }),
  parseHTML: () => [{ tag: 'figure[data-image-id]' }],
  renderHTML: ({ node, HTMLAttributes }) => {
    const { imageId, width, height, caption } = node.attrs
    const alt = caption || 'No description yet'
    const picture = ['img', { src: `/api/images/${imageId}`, alt, width, height }] as const
    return [
      'figure',
      mergeAttributes(HTMLAttributes),
      picture,
      ...(caption ? [['figcaption', caption]] : []),
    ]
  },
  addNodeView: () => ReactNodeViewRenderer(ImageBlockView),
  markdownTokenizer: {
    name: 'imageBlock',
    level: 'block',
    start: (source) => source.search(/^!\[/m),
    tokenize: (source) => {
      const found = readImageLine(source)
      return found && { type: 'imageBlock', ...found }
    },
  },
  parseMarkdown: ({ attrs }) => ({ type: 'imageBlock', attrs }),
  renderMarkdown: ({ attrs }) => writeImageLine(attrs),
})

function ImageBlockView({ node, editor, selected, updateAttributes }: ReactNodeViewProps) {
  const { imageId, width, height, caption, change } = node.attrs
  return (
    <NodeViewWrapper as="figure" data-change={change} className="my-4 text-ui">
      <img
        src={`/api/images/${imageId}`}
        alt={caption || 'No description yet'}
        width={width ?? undefined}
        height={height ?? undefined}
        data-drag-handle
        className={`h-auto max-h-[70vh] w-auto max-w-full rounded-[10px] border bg-raised ${selected ? 'border-ink-muted' : 'border-line-strong'}`}
      />
      {editor.isEditable ? (
        <input
          aria-label="Image caption"
          placeholder="Add a caption"
          maxLength={300}
          value={caption ?? ''}
          onChange={(event) => updateAttributes({ caption: event.target.value })}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
            event.preventDefault()
            editor.commands.focus()
          }}
          className="mt-2 w-full bg-transparent text-ink-soft outline-none placeholder:text-ink-muted"
        />
      ) : (
        caption && <figcaption className="mt-2">{caption}</figcaption>
      )}
    </NodeViewWrapper>
  )
}
