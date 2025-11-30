import ChatInterface from "../../components/ChatInterface";

export default function ChatPage() {
  return (
    <div className="h-full w-full overflow-hidden flex flex-col" style={{ minHeight: 0 }}>
      <ChatInterface />
    </div>
  );
}
