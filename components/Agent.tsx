"use client";

import { cn } from "@/lib/utils";
import Image from "next/image";

import { useEffect, useState } from "react";
import { hasVapiToken, vapi } from "@/lib/vapi.sdk";
import { useRouter } from "next/navigation";
import { interviewer } from "@/constants";
import { createFeedback } from "@/lib/actions/general.action";
import { toast } from "sonner";

enum CallStatus {
  INACTIVE = "INACTIVE",
  CONNECTING = "CONNECTING",
  ACTIVE = "ACTIVE",
  FINISHED = "FINISHED",
}

interface SavedMessage {
  role: "user" | "system" | "assistant";
  content: string;
}

const Agent = ({
  userName,
  userId,
  type,
  interviewId,
  questions,
}: AgentProps) => {
  const router = useRouter();
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [callStatus, setCallStatus] = useState<CallStatus>(CallStatus.INACTIVE);
  const [messages, setMessages] = useState<SavedMessage[]>([]);
  const [callError, setCallError] = useState<string | null>(null);

  useEffect(() => {
    const onCallStart = () => setCallStatus(CallStatus.ACTIVE);
    const onCallEnd = () => setCallStatus(CallStatus.FINISHED);

    const onMessage = (message: Message) => {
      if (message.type === "transcript" && message.transcriptType === "final") {
        const newMessage = { role: message.role, content: message.transcript };

        setMessages((prev) => [...prev, newMessage]);
      }
    };

    const onSpeechStart = () => setIsSpeaking(true);
    const onSpeechEnd = () => setIsSpeaking(false);

    const onError = (error: Error) => {
      console.error("Vapi error", error);
      setCallError(error.message || "The voice call failed to start.");
      setCallStatus(CallStatus.INACTIVE);
    };

    vapi.on("call-start", onCallStart);
    vapi.on("call-end", onCallEnd);
    vapi.on("message", onMessage);
    vapi.on("speech-start", onSpeechStart);
    vapi.on("speech-end", onSpeechEnd);
    vapi.on("error", onError);

    return () => {
      vapi.off("call-start", onCallStart);
      vapi.off("call-end", onCallEnd);
      vapi.off("message", onMessage);
      vapi.off("speech-start", onSpeechStart);
      vapi.off("speech-end", onSpeechEnd);
      vapi.off("error", onError);
    };
  }, []);

  const handleGenerateFeedback = async (messages: SavedMessage[]) => {
    console.log("Generate feedback here");

    const { success, feedbackId: id } = await createFeedback({
      interviewId: interviewId!,
      userId: userId!,
      transcript: messages,
    });

    if (success && id) {
      router.push(`/interview/${interviewId}/feedback`);
    } else {
      console.log("Error saving feedback");
      router.push("/");
    }
  };

  useEffect(() => {
    if (callStatus === CallStatus.FINISHED) {
      if (type === "generate") {
        router.push("/");
      } else {
        handleGenerateFeedback(messages);
      }
    }
  }, [messages, callStatus, type, userId]);

  const handleCall = async () => {
    if (callStatus === CallStatus.CONNECTING || callStatus === CallStatus.ACTIVE) {
      return;
    }

    setCallError(null);
    setCallStatus(CallStatus.CONNECTING);

    try {
      if (!hasVapiToken) {
        throw new Error("Missing NEXT_PUBLIC_VAPI_WEB_TOKEN in Vercel.");
      }

      if (type === "generate") {
        const workflowId = process.env.NEXT_PUBLIC_VAPI_WORKFLOW_ID;

        if (workflowId) {
          await withCallTimeout(
            vapi.start(workflowId, {
              variableValues: {
                username: userName,
                userid: userId,
              },
            })
          );
        } else {
          await withCallTimeout(
            vapi.start(interviewer, {
              variableValues: {
                questions:
                  "Ask the candidate what role, level, tech stack, interview type, and number of questions they want to practice.",
              },
            })
          );
        }
      } else {
        let formattedQuestions = "";

        if (questions) {
          formattedQuestions = questions
            .map((question) => `- ${question}`)
            .join("\n");
        }

        await withCallTimeout(
          vapi.start(interviewer, {
            variableValues: {
              questions: formattedQuestions,
            },
          })
        );
      }
    } catch (error) {
      console.error("Failed to start call", error);
      const message =
        error instanceof Error
          ? error.message
          : "Unable to start the voice call.";
      setCallError(message);
      toast.error(message);
      setCallStatus(CallStatus.INACTIVE);
    }
  };

  const handleDisconnect = async () => {
    setCallStatus(CallStatus.FINISHED);

    vapi.stop();
  };

  const latestMessage = messages[messages.length - 1]?.content;
  const isCallInactiveOrFinished =
    callStatus === CallStatus.INACTIVE || callStatus === CallStatus.FINISHED;

  return (
    <>
      <div className="call-view">
        <div className="card-interviewer">
          <div className="avatar">
            <Image
              src="/ai-avatar.png"
              alt="vapi"
              width={65}
              height={54}
              className="object-cover"
            />
          </div>
          <div className="flex items-center gap-2">
            {isSpeaking && (
              <span
                aria-hidden="true"
                className="size-2 rounded-full bg-success-100"
              />
            )}
            <h3>Interviewer</h3>
          </div>
        </div>
        <div className="card-border">
          <div className="card-content">
            <Image
              src="/profile.svg"
              alt="user avatar"
              width={540}
              height={540}
              className="rounded-full object-cover size-[120px]"
            />
            <h3>{userName}</h3>
          </div>
        </div>
      </div>

      {messages.length > 0 && (
        <div className="transcript-border">
          <div className="transcript">
            <p
              key={latestMessage}
              className={cn(
                "transition-opacity duration-500 opacity-0",
                "animate-fadeIn opacity-100"
              )}
            >
              {latestMessage}
            </p>
          </div>
        </div>
      )}

      {callError && (
        <p className="text-center text-sm text-destructive-100">{callError}</p>
      )}

      <div className="relative z-20 w-full flex justify-center">
        {callStatus != "ACTIVE" ? (
          <button
            className="relative z-30 btn-call disabled:cursor-not-allowed disabled:opacity-70"
            onClick={handleCall}
            disabled={callStatus === CallStatus.CONNECTING}
            type="button"
          >
            <span>{isCallInactiveOrFinished ? "Call" : "Connecting..."}</span>
          </button>
        ) : (
          <button className="btn-disconnect" onClick={handleDisconnect} type="button">
            End
          </button>
        )}
      </div>
    </>
  );
};

const withCallTimeout = <T,>(promise: Promise<T>) => {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) => {
      window.setTimeout(() => {
        reject(
          new Error(
            "Voice call did not start. Check microphone permission and Vapi environment variables."
          )
        );
      }, 15000);
    }),
  ]);
};

export default Agent;
