import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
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
      content: "Hi! I'm BulldogBlender's AI Privacy Advisor. Ask me anything about mixing, privacy best practices, or how the platform works.",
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
            transition={{ duration: 0.15, ease: "easeOut" }}
            className="fixed bottom-20 right-4 z-50 w-[360px] max-w-[calc(100vw-2rem)]"
          >
            <Card className="border-2 border-border bg-background overflow-hidden flex flex-col h-[480px]">
              <div className="flex items-center justify-between gap-2 p-4 border-b-2 border-border bg-primary/10">
                <div className="flex items-center gap-2">
                  <Bot className="w-5 h-5 retro-turquoise-accent" />
                  <span className="font-mono font-bold text-sm uppercase tracking-wider">AI Privacy Advisor</span>
                </div>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8"
                  onClick={() => setOpen(false)}
                  data-testid="button-close-chat"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>

              <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.map((msg, i) => (
                  <div
                    key={i}
                    className={`flex gap-2 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    {msg.role === "assistant" && (
                      <div className="w-7 h-7 rounded-sm bg-primary/10 border-2 border-primary/20 flex items-center justify-center shrink-0 mt-0.5">
                        <Bot className="w-3.5 h-3.5 text-primary" />
                      </div>
                    )}
                    <div
                      className={`rounded-sm px-3 py-2 text-sm max-w-[80%] border-2 ${
                        msg.role === "user"
                          ? "bg-primary text-primary-foreground border-primary-border"
                          : "bg-muted text-foreground border-muted-border"
                      }`}
                      data-testid={`chat-message-${i}`}
                    >
                      {msg.content}
                    </div>
                    {msg.role === "user" && (
                      <div className="w-7 h-7 rounded-sm bg-muted border-2 border-border flex items-center justify-center shrink-0 mt-0.5">
                        <User className="w-3.5 h-3.5" />
                      </div>
                    )}
                  </div>
                ))}
                {loading && (
                  <div className="flex gap-2 justify-start">
                    <div className="w-7 h-7 rounded-sm bg-primary/10 border-2 border-primary/20 flex items-center justify-center shrink-0">
                      <Bot className="w-3.5 h-3.5 text-primary" />
                    </div>
                    <div className="bg-muted rounded-sm px-3 py-2 border-2 border-muted-border">
                      <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                    </div>
                  </div>
                )}
              </div>

              <div className="p-3 border-t-2 border-border">
                <div className="flex gap-2">
                  <Input
                    placeholder="Ask about privacy, mixing..."
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSend()}
                    className="text-sm"
                    disabled={loading}
                    data-testid="input-chat-message"
                  />
                  <Button
                    size="icon"
                    onClick={handleSend}
                    disabled={!input.trim() || loading}
                    data-testid="button-send-chat"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.92 }}
        onClick={() => setOpen(!open)}
        className="fixed bottom-4 right-4 z-50 w-[72px] h-[72px] flex items-center justify-center"
        data-testid="button-open-chat"
        style={{ filter: "drop-shadow(2px 3px 0px rgba(0,0,0,0.2))" }}
      >
        <svg viewBox="0 0 120 100" className="absolute inset-[-8px] w-[calc(100%+16px)] h-[calc(100%+16px)]" fill="hsl(var(--primary))">
          <polygon
            points="60,2 68,28 90,5 78,30 118,18 88,38 116,50 85,52 112,75 80,62 88,92 65,68 60,98 52,70 30,95 40,62 8,78 28,52 2,48 30,38 4,22 32,30 22,5 48,28"
            stroke="hsl(var(--foreground))"
            strokeWidth="2.5"
            strokeLinejoin="miter"
          />
        </svg>
        <span className="relative z-10 text-primary-foreground">
          {open ? <X className="w-6 h-6" /> : <MessageCircle className="w-6 h-6" />}
        </span>
      </motion.button>
    </>
  );
}
