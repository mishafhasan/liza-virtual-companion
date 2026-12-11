import React from 'react';
import { Plus, MoreVertical, Trash } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Conversation } from '@/types';

interface ChatSidebarProps {
    onClose?: () => void;
    conversations: Conversation[];
    currentConversationId?: string;
    onNewChat: () => void;
    onSelectChat: (id: string) => void;
    onDeleteChat?: (id: string) => void;
}

export const ChatSidebar: React.FC<ChatSidebarProps> = ({
    onClose, conversations, currentConversationId, onNewChat, onSelectChat, onDeleteChat
}) => {
    return (
        <aside aria-label="Conversation history" className="flex h-full min-h-0 w-full shrink-0 flex-col border-r bg-card md:w-[clamp(13rem,24vw,17rem)]">
            <div className="border-b px-4 pb-4 pt-5">
                <h2 className="mb-4 pr-9 font-display text-2xl">Conversations</h2>
                <Button 
                    onClick={() => {
                        onNewChat();
                        onClose?.();
                    }} 
                    className="w-full"
                >
                    <Plus className="w-4 h-4 mr-2" />
                    New chat
                </Button>
            </div>
            <ScrollArea className="min-h-0 flex-1">
                <div className="p-2 space-y-1">
                    {conversations.length === 0 && <p className="px-3 py-4 text-sm text-muted-foreground">Your new chats will appear here.</p>}
                    {conversations.map((conv) => (
                        <div key={conv.id} className="relative group">
                            <button
                                onClick={() => {
                                    onSelectChat(conv.id);
                                    onClose?.();
                                }}
                                aria-current={currentConversationId === conv.id || undefined}
                                className={`w-full border border-transparent p-3 pr-12 rounded-xl text-left transition-colors ${currentConversationId === conv.id
                                    ? 'bg-secondary border border-primary/30 text-foreground'
                                    : 'text-muted-foreground hover:bg-muted hover:text-primary'
                                    }`}
                            >
                                <div className="font-medium truncate text-sm">{conv.title}</div>
                                <div className="text-xs text-muted-foreground mt-0.5">{conv.updatedAt.toLocaleDateString()}</div>
                            </button>

                            {onDeleteChat && (
                                <div className="absolute right-1 top-1/2 -translate-y-1/2 z-10">
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                aria-label={'Actions for ' + conv.title}
                                                className="text-muted-foreground hover:text-primary hover:bg-secondary"
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                <MoreVertical className="h-4 w-4" />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent
                                            align="end"
                                            className="bg-popover border-border text-foreground"
                                        >
                                            <DropdownMenuItem
                                                className="text-destructive focus:text-destructive focus:bg-destructive/10 cursor-pointer gap-2"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    onDeleteChat(conv.id);
                                                }}
                                            >
                                                <Trash className="w-4 h-4" />
                                                Delete Chat
                                            </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </ScrollArea>
        </aside>
    );
};
