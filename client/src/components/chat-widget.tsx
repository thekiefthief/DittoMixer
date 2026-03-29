import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MessageCircle, X, Send, Loader2, Bot, User } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { motion, AnimatePresence } from "framer-motion";

type Message = {
  role: "user" | "assistant";
  content: string;
};

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: "Hi! I'm CryptoShaker's AI Privacy Advisor. Ask me anything about anonymizing, privacy best practices, or how the platform works.",
    },
  ]);
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    const msg = input.trim();
    if (!msg || loading) return;

    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: msg }]);
    setLoading(true);

    try {
      const res = await apiRequest("POST", "/api/ai/chat", { message: msg });
      const data = await res.json();
      setMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Sorry, I couldn't process that. Please try again." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="fixed bottom-20 right-4 z-50 w-[360px] max-w-[calc(100vw-2rem)]"
          >
            <div className="rounded-2xl border-3 border-black dark:border-white/20 bg-background shadow-[6px_6px_0_#000] dark:shadow-[6px_6px_0_rgba(255,255,255,0.1)] overflow-hidden flex flex-col h-[480px]">
              <div className="flex items-center justify-between gap-2 px-4 py-3 border-b-3 border-black dark:border-white/20 bg-[var(--memphis-purple)] text-white">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center border-2 border-black dark:border-white/30">
                    <Bot className="w-4 h-4" />
                  </div>
                  <span className="font-bold text-sm uppercase tracking-wider">AI Privacy Advisor</span>
                </div>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7 rounded-full text-white hover:bg-white/20"
                  onClick={() => setOpen(false)}
                  data-testid="button-close-chat"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>

              <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages.map((msg, i) => (
                  <div
                    key={i}
                    className={`flex gap-2 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    {msg.role === "assistant" && (
                      <div className="w-6 h-6 rounded-full bg-[var(--memphis-mint)] flex items-center justify-center shrink-0 mt-1 border-2 border-black dark:border-white/30">
                        <Bot className="w-3.5 h-3.5 text-black" />
                      </div>
                    )}
                    <div
                      className={`rounded-2xl px-3.5 py-2 text-sm max-w-[80%] leading-relaxed border-2 ${
                        msg.role === "user"
                          ? "bg-[var(--memphis-pink)] text-white border-black dark:border-white/30"
                          : "bg-muted/60 text-foreground border-black/10 dark:border-white/10"
                      }`}
                      data-testid={`chat-message-${i}`}
                    >
                      {msg.content}
                    </div>
                    {msg.role === "user" && (
                      <div className="w-6 h-6 rounded-full bg-[var(--memphis-yellow)] flex items-center justify-center shrink-0 mt-1 border-2 border-black dark:border-white/30">
                        <User className="w-3.5 h-3.5 text-black" />
                      </div>
                    )}
                  </div>
                ))}
                {loading && (
                  <div className="flex gap-2 justify-start">
                    <div className="w-6 h-6 rounded-full bg-[var(--memphis-mint)] flex items-center justify-center shrink-0 border-2 border-black dark:border-white/30">
                      <Bot className="w-3.5 h-3.5 text-black" />
                    </div>
                    <div className="bg-muted/60 rounded-2xl px-3.5 py-2 border-2 border-black/10 dark:border-white/10">
                      <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                    </div>
                  </div>
                )}
              </div>

              <div className="p-3 border-t-3 border-black dark:border-white/20">
                <div className="flex gap-2">
                  <Input
                    placeholder="Ask about privacy, anonymizing..."
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSend()}
                    className="text-sm rounded-full border-2 border-black/20 dark:border-white/20"
                    disabled={loading}
                    data-testid="input-chat-message"
                  />
                  <Button
                    size="icon"
                    className="rounded-full shrink-0 memphis-btn border-2"
                    onClick={handleSend}
                    disabled={!input.trim() || loading}
                    data-testid="button-send-chat"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setOpen(!open)}
        className="fixed bottom-4 right-4 z-50 w-14 h-14 rounded-full bg-[var(--memphis-purple)] text-white flex items-center justify-center border-3 border-black dark:border-white/20 shadow-[4px_4px_0_#000] dark:shadow-[4px_4px_0_rgba(255,255,255,0.15)]"
        data-testid="button-open-chat"
      >
        {open ? <X className="w-5 h-5" /> : <MessageCircle className="w-5 h-5" />}
      </motion.button>
    </>
  );
}
