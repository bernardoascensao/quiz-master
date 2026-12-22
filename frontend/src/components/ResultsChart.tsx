import { ScoreData } from "../types/socketEvents";
import { isCurrentPlayer } from "../utils/scores";
import Avatar from "./Avatar";

type CurrentUser = { name: string; picture: string } | null;

// Headline for the final screen, from the point of view of the current player
function getOutcome(scores: ScoreData[], currentUser: CurrentUser): { title: string; message: string } {
  const topScore = Math.max(...scores.map(s => s.score));
  const winners = scores.filter(s => s.score === topScore);
  const me = scores.find(s => isCurrentPlayer(s, currentUser));

  if (scores.length > 1 && winners.length === scores.length) {
    return {
      title: "It's a tie!",
      message: topScore === 0 ? "Nobody scored this time." : `You both scored ${topScore}.`,
    };
  }
  if (!me) {
    return { title: "Final Results", message: "Thanks for playing!" };
  }
  if (winners.includes(me)) {
    return { title: "You won! 🏆", message: "Congratulations!" };
  }
  return { title: "You lost this time", message: "Better luck next time!" };
}

export default function ResultsChart({ scores, currentUser, onLeave }: { scores: ScoreData[]; currentUser: CurrentUser; onLeave: () => void }) {
  const maxScore = Math.max(...scores.map(s => s.score), 1); // min 1 to avoid division by zero
  const winnerScore = Math.max(...scores.map(s => s.score));
  const outcome = getOutcome(scores, currentUser);

  return (
    <div className="flex flex-col items-center w-full">
      <h2 className="text-3xl font-bold text-gray-800 mb-2">{outcome.title}</h2>
      <p className="text-gray-700 mb-8">{outcome.message}</p>

      {/* Container of the Chart: Sets the max height and baseline */}
      <div className="w-full h-96 flex items-end justify-center gap-4 border-b-2 border-gray-300 px-2">
        {scores.map((player, index) => {
          const isWinner = player.score === winnerScore && winnerScore > 0;
          const isMe = isCurrentPlayer(player, currentUser);
          // Calculate the height of the bar relative to the height of the container
          const barHeight = `${(player.score / maxScore) * 60}%`; // We use 60% to leave space for the score

          return (
            // This makes the items stack from bottom to top.
            <div
              key={index}
              role="group"
              aria-label={`${player.name}: ${player.score} points${isWinner ? ", winner" : ""}`}
              className="flex flex-col-reverse items-center w-20 h-full text-center gap-2"
            >

              {/* Order in the code: Background -> Middle -> Top */}

              {/* BACKGROUND: Image and Name */}
              <div className="flex flex-col items-center w-full">
                <Avatar name={player.name} picture={player.picture} className="w-10 h-10 rounded-full border-2" />
                <span className="text-sm font-medium mt-1 truncate w-full" title={player.name}>
                  {isMe ? "You" : player.name}
                </span>
              </div>

              {/* MIDDLE: The bar with dynamic height */}
              <div
                aria-hidden="true"
                className={`w-1/2 h-full rounded-t-md transition-all duration-700 ease-out ${isWinner ? 'bg-yellow-400' : 'bg-indigo-500'}`}
                style={{ height: barHeight }}
              ></div>

              {/* TOP: Crown and Score */}
              <div className="flex flex-col items-center">
                <span className="text-2xl h-8 flex items-center justify-center" aria-hidden="true">
                  {isWinner ? "👑" : null}
                </span>
                <span className="font-bold text-lg">{player.score}</span>
              </div>
            </div>
          );
        })}
      </div>

      <button
        onClick={onLeave}
        className="mt-8 px-6 py-2 bg-red-700 text-white rounded-lg hover:bg-red-800 transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
      >
        Back to Lobby
      </button>
    </div>
  );
}