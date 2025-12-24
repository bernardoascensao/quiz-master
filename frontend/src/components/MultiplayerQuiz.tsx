import { useEffect, useRef, useState } from "react";
import { type Socket } from "socket.io-client";
import { useAuth } from "../context/authContext";
import LobbyHeader from "./LobbyHeader";
import ResultsChart from "./ResultsChart";
import { Question } from "../types/question";
import { ServerToClientEvents, ClientToServerEvents } from "../types/socketEvents";

const QUESTION_TIME_IN_SECONDS = 15; // seconds for each question
const RESULTS_DELAY_IN_SECONDS = 2; // 2 seconds delay to show results before moving to the next question

export default function MultiplayerQuiz({ socket, roomId, quitRoom }: { socket: Socket<ServerToClientEvents, ClientToServerEvents>; roomId: string; quitRoom: () => void }) {
  const { user, logout } = useAuth();

  const [questions, setQuestions] = useState<Question[]>([]);
  const [gameState, setGameState] = useState<"waiting" | "countdown" | "question" | "results" | "finished">("waiting");
  const [initialCountdown, setInitialCountdown] = useState<number | null>(null);
  
  const [currentIndex, setCurrentIndex] = useState(0);
  const [hasAnswered, setHasAnswered] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number>(QUESTION_TIME_IN_SECONDS);
  const [finalScores, setFinalScores] = useState<{ name: string, score: number, picture: string }[]>([]);

  useEffect(() => {
    if (roomId && user && socket) {
      socket.emit("player:ready", user, roomId);    
    }
  }, [socket, roomId, user]);   // this prevents 'emits' when the socket is not ready yet

  // Use effect to handle socket events
  // This will set the game state based on the events received from the server
  // It also handles the countdown, question start, and results display
  // IMPORTANT: This effect should only run once when the component mounts
  // and when the socket or roomId changes, to avoid adding multiple listeners
  // and to ensure the listeners have the correct states of the variables
  // Also, we need to clear the listeners when the component unmounts or when the socket changes
  // to avoid memory leaks and old listeners being called with outdated states
  useEffect(() => {
    if (!socket) return;

    const handleCountdown = ({ timeLeft }: { timeLeft: number }) => {
      setInitialCountdown(timeLeft);
      setGameState("countdown");
    };

    const handleGameStart = ({ questions: newQuestions }: { questions: Question[] }) => {
      setQuestions(newQuestions);
      setGameState("question");
      setInitialCountdown(null);
      setCurrentIndex(0);
      setHasAnswered(false);
    };

    const handleAllAnswered = () => {
      setGameState("results");
    };

    const handleAnswerUpdate = ({ player, answer }: { player: string; answer: string }) => {
      console.log(`${player} answered: ${answer}`);
    };

    const handleScores = ({ scores }: { scores: { name: string; score: number; picture: string }[] }) => {
      setFinalScores(scores);
      setGameState("finished");
    };

    const handleCancelled = ({ message }: { message: string }) => {
      alert(message);
      quitRoom();
    };

    // registering the handlers
    socket.on("game:countdown", handleCountdown);
    socket.on("game:start", handleGameStart);
    socket.on("allAnswered", handleAllAnswered);
    socket.on("answerUpdate", handleAnswerUpdate);
    socket.on("game:scores", handleScores);
    socket.on("game:cancelled", handleCancelled);

    // cleanup function to remove listeners
    return () => {
      socket.off("game:countdown", handleCountdown);
      socket.off("game:start", handleGameStart);
      socket.off("allAnswered", handleAllAnswered);
      socket.off("answerUpdate", handleAnswerUpdate);
      socket.off("game:scores", handleScores);
      socket.off("game:cancelled", handleCancelled);
    };
  }, [socket, quitRoom]);   // we added quitRoom just for good practice, although it should not change

  // Effect to handle the timer logic based on the game state
  // This will start the timer when the game state is "question" or "countdown"
  // and will handle the transition to the next question or results display
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | ReturnType<typeof setInterval>;
    let isInterval = false;

    if (gameState === "question") {
      setTimeLeft(QUESTION_TIME_IN_SECONDS); // Reset timer
      isInterval = true;

      timer = setInterval(() => {
        setTimeLeft((prevTime) => {
          if (prevTime <= 1) {
            clearInterval(timer as ReturnType<typeof setInterval>);
            if (!hasAnsweredRef.current) {
              handleAnswer(questions[currentIndex]?.id, "");
            }
            return 0;
          }
          return prevTime - 1;
        });
      }, 1000);
    }

    else if (gameState === "results") {
      isInterval = false;

      timer = setTimeout(() => {
        if (currentIndex < questions.length - 1) {
          setCurrentIndex((prev) => prev + 1);
          setHasAnswered(false);
          setGameState("question");
        } else {
          socket.emit("game:finished", roomId);
        }
      }, RESULTS_DELAY_IN_SECONDS * 1000);
    }

    else if (gameState === "countdown") {
      isInterval = true;

      timer = setInterval(() => {
        setInitialCountdown((prev) => {
          if (prev === null || prev <= 1) {
            clearInterval(timer as ReturnType<typeof setInterval>);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    // Cleanup for both interval and timeout
    return () => {
      if (isInterval) {
        clearInterval(timer as ReturnType<typeof setInterval>);
      } else {
        clearTimeout(timer as ReturnType<typeof setTimeout>);
      }
    };

  }, [gameState, currentIndex]);

  // Ref to keep track of hasAnswered state in the timer effect without causing re-renders
  // (that would reset the timer) when hasAnswered changes if we included it in the dependency array of the useEffect above
  const hasAnsweredRef = useRef(false);
  useEffect(() => {
    hasAnsweredRef.current = hasAnswered;
  }, [hasAnswered]);

  const handleAnswer = (questionId: number, answer: string) => {
    if (!user || !socket || hasAnswered) return;
    setHasAnswered(true);
    socket.emit("answer", { player: { id: user.id, name: user.name }, answer: answer, questionId: questionId });
  };

  const handleLeaveRoom = () => {
    if (!socket || !roomId || !user) return;
    socket.emit("rooms:leave", roomId, user.id);
    quitRoom();
  };

  const renderContent = () => {
    const currentQuestion = questions[currentIndex];
    
    switch (gameState) {
      case "waiting":
        return <div className="text-center">Waiting for players...</div>;

      case "countdown":
        return <div className="text-center text-4xl font-bold">Game starting in {initialCountdown}...</div>;

      case "question":
      case "results":
        if (!currentQuestion) {
           return <div className="text-center">Loading...</div>;
        }
        return (
          <>
            {/* Container for quiz progress and question count */}
            <div className="mb-4">
              <div className="flex justify-between items-center text-sm text-gray-600 mb-1">
                <p>Progress</p>
                <p>Question <span className="font-bold">{currentIndex + 1}</span> of <span className="font-bold">{questions.length}</span></p>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2.5">
                <div
                  className="bg-indigo-600 h-2.5 rounded-full transition-all duration-300"
                  style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
                ></div>
              </div>
            </div>

            {/* Container for question timer */}
            <div className="relative h-8 w-full mb-6">
                <div className="absolute top-0 left-0 w-full h-1 bg-gray-200 rounded-full">
                    <div 
                        className="h-1 bg-green-500 rounded-full transition-all duration-1000 linear"
                        style={{ width: `${(timeLeft / QUESTION_TIME_IN_SECONDS) * 100}%` }}
                    ></div>
                </div>
                <p className="absolute right-0 top-2 text-xs font-mono text-gray-500">{timeLeft}s left</p>
            </div>

            <h1 className="text-xl font-bold mb-4 text-center">{currentQuestion.question}</h1>
            
            <div className="space-y-3">
              {currentQuestion.options.map((option) => {
                const isCorrect = option === currentQuestion.answer;
                const showGreen = (hasAnswered || gameState === 'results') && isCorrect;

                return (
                  <button 
                    key={option} 
                    onClick={() => handleAnswer(currentQuestion.id, option)} 
                    disabled={hasAnswered || gameState === 'results'}
                    className={`w-full p-3 rounded-lg font-medium cursor-pointer transition text-white
                      ${
                        hasAnswered || gameState === 'results'
                          ? showGreen
                            ? "bg-green-500"
                            : "bg-gray-400 cursor-not-allowed"
                          : "bg-blue-500 hover:bg-blue-600"
                      }
                    `}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </>
        );

      case "finished":
        return <ResultsChart scores={finalScores} onLeave={() => handleLeaveRoom()} />;

      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-blue-100 to-indigo-200 p-4">
      <LobbyHeader user={user!} logout={logout} />
      <div className="bg-white shadow-xl rounded-2xl max-h-[70vh] p-6 max-w-md w-full">
        {renderContent()}
      </div>
    </div>
  );

}