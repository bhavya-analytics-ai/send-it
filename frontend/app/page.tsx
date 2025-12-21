import TextInput from "@/components/TextInput";
import PerceptionBar from "@/components/PerceptionBar";

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-4 p-6">
      <h1 className="text-4xl font-bold">SEND IT</h1>
      <TextInput />
      <PerceptionBar />
    </main>
  );
}
