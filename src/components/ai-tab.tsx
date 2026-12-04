import { Archive, Copy, MoreHorizontal, PanelLeft, PanelsTopLeft, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger } from "@/components/ui/context-menu";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

type Props = {
  name: string;
  dot: string;
  active: boolean;
  vertical: boolean;
  canCloseOthers: boolean;
  canCloseRight: boolean;
  onSelect: () => void;
  onNew: () => void;
  onDuplicate: () => void;
  onClose: () => void;
  onCloseOthers: () => void;
  onCloseRight: () => void;
  onToggleLayout: () => void;
  menus?: boolean;
  onArchive?: () => void;
};

/** The same commands are available from right-click and the left-click menu. */
export function AiTab(props: Props) {
  const actions = (context: boolean) => {
    const Item = context ? ContextMenuItem : DropdownMenuItem;
    const Separator = context ? ContextMenuSeparator : DropdownMenuSeparator;
    return <>
      <Item className="gap-2" onSelect={props.onNew}><Plus size={14} /> New tab to the right</Item>
      <Item className="gap-2" onSelect={props.onDuplicate}><Copy size={14} /> Duplicate</Item>
      {props.onArchive && <Item className="gap-2" onSelect={props.onArchive}><Archive size={14} /> Archive chat</Item>}
      <Separator />
      <Item className="gap-2" onSelect={props.onToggleLayout}>
        {props.vertical ? <PanelsTopLeft size={14} /> : <PanelLeft size={14} />}
        {props.vertical ? "Show tabs horizontally" : "Show tabs vertically"}
      </Item>
      <Separator />
      <Item className="gap-2" onSelect={props.onClose}><X size={14} /> Close</Item>
      <Item disabled={!props.canCloseOthers} onSelect={props.onCloseOthers}>Close other tabs</Item>
      <Item disabled={!props.canCloseRight} onSelect={props.onCloseRight}>Close tabs to the right</Item>
    </>;
  };

  const tab = <div title={props.name} className={`group flex shrink-0 items-center gap-1 text-sm ${props.vertical ? "w-full rounded-md" : "w-44 rounded-t-lg"} ${props.active ? "bg-background" : "text-muted-foreground hover:bg-background/50"}`}
        ref={props.active ? (el) => { el?.scrollIntoView({ block: "nearest", inline: "nearest" }); } : undefined}>
        <Button variant="ghost" role="tab" aria-selected={props.active} aria-label={props.name} onClick={props.onSelect}
          className="h-10 min-w-0 flex-1 justify-start gap-2 px-2 font-normal hover:bg-transparent">
          <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${props.dot}`} />
          <span className="truncate">{props.name}</span>
        </Button>
        {props.menus !== false && <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label={`Tab menu for ${props.name}`} title="Tab menu" className="h-6 w-6 shrink-0"><MoreHorizontal size={14} /></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-56">{actions(false)}</DropdownMenuContent>
        </DropdownMenu>}
        <Button variant="ghost" size="icon" aria-label={`Close ${props.name}`} title="Close tab" onClick={props.onClose} className="mr-1 h-6 w-6 shrink-0"><X size={14} /></Button>
      </div>;
  if (props.menus === false) return tab;
  return <ContextMenu>
    <ContextMenuTrigger asChild>{tab}
    </ContextMenuTrigger>
    <ContextMenuContent className="w-56">{actions(true)}</ContextMenuContent>
  </ContextMenu>;
}