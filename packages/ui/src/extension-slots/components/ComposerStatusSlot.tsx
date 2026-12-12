import { memo } from "react";
import type { LucideIcon } from "lucide-react";
import type { SlotIconVariant } from "@zcode/shared/extension-host";
import { TID_EXTENSION_COMPOSER_STATUS } from "@zcode/shared/test-ids";
import { Button } from "@/components/ui/button.js";
import { cn } from "@/components/lib/utils.js";
import { ControlHintTooltip } from "@/ControlHintTooltip.js";
import { useZCodeIntl } from "@/i18n/IntlProvider.js";
import { resolveLocalizedText } from "@/extension-slots/domain/slotSelectors.js";
import { useComposerStatusSlot } from "@/extension-slots/adapters/useExtensionSlots.js";
import {
  hasExtensionIconPair,
  resolveExtensionIcon,
} from "@/extension-slots/components/extensionIcons.js";
import type { ComposerStatusSlotProps, ExtensionSlotEntry } from "@/extension-slots/contract.js";

/**
 * composer.status 插槽：输入框工具栏、上下文用量圆环左边。
 * 只在桌面本机 Host 提供扩展门面时有内容；Web 与手机远控不渲染。
 */
function ComposerStatusSlotImpl(props: ComposerStatusSlotProps) {
  const model = useComposerStatusSlot(props);
  if (!model || model.items.length === 0) return null;
  return (
    <>
      {model.items.map((entry) => (
        <ComposerStatusItem key={entry.item.id} entry={entry} runCommand={model.runCommand} />
      ))}
    </>
  );
}

function ComposerStatusItem({
  entry,
  runCommand,
}: {
  entry: ExtensionSlotEntry;
  runCommand: (commandId: string) => void;
}) {
  const { locale } = useZCodeIntl();
  const { item, value } = entry;
  const Icon = resolveExtensionIcon(item.icon);
  const title = resolveLocalizedText(item.title, locale);
  const tooltip = value.tooltip || title || value.text || "";
  return (
    <ControlHintTooltip title={tooltip}>
      <Button
        type="button"
        variant="ghost"
        size="default"
        data-testid={TID_EXTENSION_COMPOSER_STATUS}
        data-extension-item={item.id}
        // 扩展条目在工具栏空间不足时最先收起（只留图标），见 composer-toolbar-layout/CONTRACT.md。
        data-composer-collapse-priority="extension"
        aria-label={tooltip}
        // composer.status 只接受 command target（EXTENSION_SLOTS）。
        onClick={item.target.kind === "command" ? () => runCommand(item.target.id) : undefined}
        className="group/ext h-7 w-fit max-w-40 shrink-0 justify-center gap-1 rounded-lg px-1.5 text-ui-sm text-foreground-subtle data-[composer-compact=true]:size-7 data-[composer-compact=true]:gap-0 data-[composer-compact=true]:p-0"
      >
        <ComposerStatusIcon
          icon={Icon}
          variant={value.iconVariant ?? "outline"}
          pairable={hasExtensionIconPair(item.icon)}
        />
        <span className="truncate whitespace-nowrap tabular-nums group-data-[composer-compact=true]/ext:hidden">
          {value.text}
        </span>
      </Button>
    </ControlHintTooltip>
  );
}

/**
 * 条目图标按动态值 `iconVariant` 切换形态（docs/plugins/extension-host.md §6）。三种形态占同一个
 * size-3.5 盒子，按钮尺寸不变；成对形态目前只有 zap，其他图标按实心渲染。
 * 成对形态里上层闪电靠一圈背景色的描边与下层分开：变量跟随按钮的默认与悬停背景；输入框聚焦时的
 * 背景与默认值只差一档，不单独跟随。
 */
function ComposerStatusIcon({
  icon: Icon,
  variant,
  pairable,
}: {
  icon: LucideIcon;
  variant: SlotIconVariant;
  pairable: boolean;
}) {
  if (variant === "double" && pairable) {
    return (
      <span
        className="relative inline-flex size-3.5 shrink-0 items-center justify-center text-foreground [--composer-status-icon-gap:var(--color-input)] group-hover/ext:[--composer-status-icon-gap:var(--color-hover)]"
        data-icon-variant={variant}
        aria-hidden
      >
        {/* 错位以水平为主：闪电本身沿斜线延伸，沿它的方向错位会让两个叠成一个。 */}
        <Icon className="absolute left-0 top-0 size-2.5" fill="currentColor" />
        <Icon
          className="absolute right-0 bottom-0.5 size-2.5 [stroke:var(--composer-status-icon-gap)] [paint-order:stroke]"
          fill="currentColor"
          strokeWidth={5}
        />
      </span>
    );
  }
  // 线框用 transparent 而不是 lucide 默认的 none：none 不是颜色，无法与实心做颜色过渡。
  const filled = variant !== "outline";
  return (
    <Icon
      className={cn(
        "size-3.5 shrink-0 transition-colors duration-150 motion-reduce:transition-none",
        filled && "text-foreground",
      )}
      fill={filled ? "currentColor" : "transparent"}
      data-icon-variant={variant}
      aria-hidden
    />
  );
}

export const ComposerStatusSlot = memo(ComposerStatusSlotImpl);
