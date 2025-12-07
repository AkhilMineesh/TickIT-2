import ChatInterface from "../../components/ChatInterface";

export default function ChatPage() {
  return (
    <div className="overflow-hidden flex flex-col" style={{ minHeight: 0 }}>
      <ChatInterface />
    </div>
  );
}
