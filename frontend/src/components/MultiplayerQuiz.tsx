import { useEffect, useState } from "react";
import { type Socket } from "socket.io-client";
import { useAuth } from "../hooks/useAuth";
import LobbyHeader from "./LobbyHeader";
import ResultsChart from "./ResultsChart";
import Avatar from "./Avatar";
import { Question } from "../types/question";
import { ServerToClientEvents, ClientToServerEvents, ScoreData } from "../types/socketEvents";
import { isCurrentPlayer } from "../utils/scores";

type GameState = "waiting" | "countdown" | "question" | "results" | "finished";

// The server owns the game: it decides when each question starts and ends, and who won.
// This component only renders what the server announces and sends the player's answer.
export default function MultiplayerQuiz({ socket, roomId, quitRoom }: { socket: Socket<ServerToClientEvents, ClientToServerEvents>; roomId: string; quitRoom: (message?: string) => void }) {
  const { user, logout } = useAuth();

  const [gameState, setGameState] = useState<GameState>("waiting");
  const [question, setQuestion] = useState<Question | null>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null); // the option the player picked
  const [correctAnswer, setCorrectAnswer] = useState<string | null>(null); // only known once the question is over
  const [answeredCount, setAnsweredCount] = useState(0); // how many players already answered this question
  const [runningScores, setRunningScores] = useState<ScoreData[]>([]); // scores after the last question
  const [finalScores, setFinalScores] = useState<ScoreData[]>([]);

  // Server-driven timer: `deadline` is a SERVER timestamp, `clockOffset` = serverTime - localTime
  const [deadline, setDeadline] = useState<number | null>(null);
  const [durationMs, setDurationMs] = useState(1);
  const [clockOffset, setClockOffset] = useState(0);
  const [remainingMs, setRemainingMs] = useState(0);

  useEffect(() => {
    if (roomId && user && socket) {
      socket.emit("player:ready", roomId);
    }
  }, [socket, roomId, user]);   // this prevents 'emits' when the socket is not ready yet

  // Socket listeners. Named handlers so that cleanup removes exactly these functions.
  useEffect(() => {
    if (!socket) return;

    const handleCountdown: ServerToClientEvents["game:countdown"] = ({ timeLeft, endsAt, serverTime }) => {
      setClockOffset(serverTime - Date.now());
      setDeadline(endsAt);
      setDurationMs(timeLeft * 1000);
      setGameState("countdown");
    };

    const handleQuestionStart: ServerToClientEvents["question:start"] = (payload) => {
      setClockOffset(payload.serverTime - Date.now());
      setDeadline(payload.endsAt);
      setDurationMs(payload.durationMs);
      setQuestion(payload.question);
      setQuestionIndex(payload.index);
      setTotalQuestions(payload.total);
      setSelectedAnswer(null);
      setCorrectAnswer(null);
      setAnsweredCount(0);
      setGameState("question");
    };

    // Somebody (maybe us) answered: we only know THAT it happened, never what was chosen
    const handleAnswerUpdate: ServerToClientEvents["answerUpdate"] = () => {
      setAnsweredCount((count) => count + 1);
    };

    const handleQuestionResults: ServerToClientEvents["question:results"] = ({ correctAnswer, yourAnswer, scores }) => {
      setCorrectAnswer(correctAnswer);
      setSelectedAnswer(yourAnswer);
      setRunningScores(scores);
      setDeadline(null);
      setGameState("results");
    };

    const handleScores: ServerToClientEvents["game:scores"] = ({ scores }) => {
      setFinalScores(scores);
      setGameState("finished");
    };

    // The lobby shows the message (no blocking alert())
    const handleCancelled: ServerToClientEvents["game:cancelled"] = ({ message }) => {
      quitRoom(message);
    };

    socket.on("game:countdown", handleCountdown);
    socket.on("question:start", handleQuestionStart);
    socket.on("answerUpdate", handleAnswerUpdate);
    socket.on("question:results", handleQuestionResults);
    socket.on("game:scores", handleScores);
    socket.on("game:cancelled", handleCancelled);

    return () => {
      socket.off("game:countdown", handleCountdown);
      socket.off("question:start", handleQuestionStart);
      socket.off("answerUpdate", handleAnswerUpdate);
      socket.off("question:results", handleQuestionResults);
      socket.off("game:scores", handleScores);
      socket.off("game:cancelled", handleCancelled);
    };
  }, [socket, quitRoom]);

  // Display-only ticker: computes the time left from the server deadline
  useEffect(() => {
    if (deadline === null) return;

    const tick = () => setRemainingMs(Math.max(0, deadline - (Date.now() + clockOffset)));
    tick();
    const interval = setInterval(tick, 200);
    return () => clearInterval(interval);
  }, [deadline, clockOffset]);

  const handleAnswer = (option: string) => {
    if (!socket || !question || gameState !== "question" || selectedAnswer !== null) return;
    setSelectedAnswer(option);
    socket.emit("answer", { answer: option, questionId: question.id });
  };

  const handleLeaveRoom = () => {
    if (!socket || !roomId) return;
    socket.emit("rooms:leave", roomId);
    quitRoom();
  };

  // Message shown under the options
  const getStatusMessage = (): { text: string; style: string } => {
    if (gameState === "results") {
      if (selectedAnswer === null) return { text: "Time's up!", style: "text-amber-800" };
      if (selectedAnswer === correctAnswer) return { text: "Correct!", style: "text-green-800" };
      return { text: "Wrong answer", style: "text-red-700" };
    }
    if (selectedAnswer !== null) return { text: "Answer locked. Waiting for your opponent...", style: "text-gray-700" };
    if (answeredCount > 0) return { text: "Your opponent already answered!", style: "text-indigo-700" };
    return { text: "", style: "text-gray-700" };
  };

  const renderContent = () => {
    const timeLeftMs = gameState === "question" ? remainingMs : 0;

    switch (gameState) {
      case "waiting":
        return (
          <div className="text-center space-y-4">
            <p>Waiting for players...</p>
            <button
              onClick={handleLeaveRoom}
              className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-600"
            >
              Leave room
            </button>
          </div>
        );

      case "countdown":
        return <div role="timer" className="text-center text-4xl font-bold">Game starting in {Math.ceil(remainingMs / 1000)}...</div>;

      case "question":
      case "results": {
        if (!question) {
          return <div className="text-center">Loading...</div>;
        }
        const status = getStatusMessage();

        return (
          <>
            {/* Container for quiz progress and question count */}
            <div className="mb-4">
              <div className="flex justify-between items-center text-sm text-gray-700 mb-1">
                <p>Progress</p>
                <p>Question <span className="font-bold">{questionIndex + 1}</span> of <span className="font-bold">{totalQuestions}</span></p>
              </div>
              <div
                role="progressbar"
                aria-label="Quiz progress"
                aria-valuemin={0}
                aria-valuemax={totalQuestions}
                aria-valuenow={questionIndex + 1}
                className="w-full bg-gray-200 rounded-full h-2.5"
              >
                <div
                  className="bg-indigo-600 h-2.5 rounded-full transition-all duration-300"
                  style={{ width: `${((questionIndex + 1) / totalQuestions) * 100}%` }}
                ></div>
              </div>
            </div>

            {/* Container for question timer */}
            <div className="relative h-8 w-full mb-6">
              <div className="absolute top-0 left-0 w-full h-1 bg-gray-200 rounded-full" aria-hidden="true">
                <div
                  className="h-1 bg-green-600 rounded-full transition-all duration-200 ease-linear"
                  style={{ width: `${(timeLeftMs / durationMs) * 100}%` }}
                ></div>
              </div>
              <p role="timer" aria-live="off" className="absolute right-0 top-2 text-xs font-mono text-gray-700">
                {Math.ceil(timeLeftMs / 1000)}s left
              </p>
            </div>

            <h1 lang="pt" className="text-xl font-bold mb-4 text-center">{question.question}</h1>

            <div role="group" aria-label="Answer options" className="space-y-3">
              {question.options.map((option) => {
                const locked = selectedAnswer !== null || gameState === "results";

                // Colors keep a contrast of at least 4.5:1 with white text. Results also use a
                // symbol, so the outcome never depends on color alone.
                let color = "bg-blue-600 hover:bg-blue-700";
                let mark = "";
                if (gameState === "results") {
                  if (option === correctAnswer) { color = "bg-green-700"; mark = "✓ "; }
                  else if (option === selectedAnswer) { color = "bg-red-600"; mark = "✗ "; }
                  else color = "bg-gray-500";
                } else if (selectedAnswer !== null) {
                  // Answered, waiting for the server to close the question
                  color = option === selectedAnswer ? "bg-indigo-700" : "bg-gray-500";
                }

                return (
                  <button
                    key={option}
                    lang="pt"
                    onClick={() => handleAnswer(option)}
                    disabled={locked}
                    className={`w-full p-3 rounded-lg font-medium transition text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 ${locked ? "cursor-not-allowed" : "cursor-pointer"} ${color}`}
                  >
                    {mark}{option}
                  </button>
                );
              })}
            </div>

            {/* Fixed height so the layout does not jump when the message appears */}
            <p role="status" aria-live="polite" className={`mt-4 min-h-6 text-center text-sm font-semibold ${status.style}`}>
              {status.text}
            </p>

            {gameState === "results" && runningScores.length > 0 && (
              <ul aria-label="Scores" className="mt-2 flex justify-center gap-6">
                {runningScores.map((player, index) => (
                  <li key={index} className="flex items-center gap-2 text-sm">
                    <Avatar name={player.name} picture={player.picture} className="w-7 h-7 rounded-full" />
                    <span className="font-medium">{isCurrentPlayer(player, user) ? "You" : player.name}</span>
                    <span className="font-bold">{player.score}</span>
                  </li>
                ))}
              </ul>
            )}
          </>
        );
      }

      case "finished":
        return <ResultsChart scores={finalScores} currentUser={user} onLeave={handleLeaveRoom} />;

      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-linear-to-br from-blue-100 to-indigo-200 p-4 pt-28">
      <LobbyHeader user={user!} logout={logout} />
      <div className="bg-white shadow-xl rounded-2xl max-h-[75vh] overflow-y-auto p-6 max-w-md w-full">
        {renderContent()}
      </div>
    </div>
  );

}