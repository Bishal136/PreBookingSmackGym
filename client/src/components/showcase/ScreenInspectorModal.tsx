import { Check } from 'lucide-react';
import { Modal } from '../ui';
import { AndroidPhoneFrame, BrowserMockupFrame } from './DeviceFrames';

export interface ScreenInspectorItem {
  title: string;
  description: string;
  kind: 'web' | 'android';
  url?: string;
  image: string;
  alt: string;
  highlights?: readonly string[];
}

export interface ScreenInspectorModalProps {
  item: ScreenInspectorItem | null;
  onClose: () => void;
}

/**
 * Shared lightbox inspector allowing crisp full-resolution inspection
 * of any Web SaaS dashboard or Android mobile preview without clipped text.
 */
export function ScreenInspectorModal({
  item,
  onClose,
}: ScreenInspectorModalProps) {
  return (
    <Modal
      isOpen={item !== null}
      onClose={onClose}
      title={item?.title ?? ''}
      description={item?.description}
      maxWidthClassName={item?.kind === 'android' ? 'max-w-lg' : 'max-w-5xl'}
    >
      {item ? (
        <div className="space-y-4">
          {item.kind === 'web' ? (
            <BrowserMockupFrame
              url={item.url ?? 'smackgym.co.uk'}
              imageSrc={item.image}
              imageAlt={item.alt}
              className="w-full"
            />
          ) : (
            <div className="flex justify-center rounded-2xl border border-line-subtle bg-[#0a0d0d] p-4">
              <AndroidPhoneFrame
                imageSrc={item.image}
                imageAlt={item.alt}
                className="w-[260px] sm:w-[290px]"
              />
            </div>
          )}

          {item.highlights && item.highlights.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {item.highlights.map((detail) => (
                <span
                  key={detail}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#2a3926] bg-[#111912] px-3 py-1 text-xs font-medium text-primary-soft"
                >
                  <Check
                    className="h-3 w-3 shrink-0 text-electric-lime"
                    aria-hidden="true"
                  />
                  {detail}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </Modal>
  );
}
