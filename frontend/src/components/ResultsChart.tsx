type ScoreData = {
  name: string;
  score: number;
  picture: string;
};

export default function ResultsChart({ scores, onLeave }: { scores: ScoreData[], onLeave: () => void }) {
  const maxScore = Math.max(...scores.map(s => s.score), 1); // min 1 to avoid division by zero
  const winnerScore = Math.max(...scores.map(s => s.score));

  return (
    <div className="flex flex-col items-center w-full">
      <h2 className="text-3xl font-bold text-gray-800 mb-2">Final Results</h2>
      <p className="text-gray-600 mb-8">Congratulations to all players!</p>

      {/* Container of the Chart: Sets the max height and baseline */}
      <div className="w-full h-96 flex items-end justify-center gap-4 border-b-2 border-gray-300 px-2">
        {scores.map((player) => {
          const index = scores.indexOf(player);
          const isWinner = player.score === winnerScore && winnerScore > 0;
          // Calculate the height of the bar relative to the height of the container
          const barHeight = `${(player.score / maxScore) * 60}%`; // We use 60% to leave space for the score

          return (
            // This makes the items stack from bottom to top.
            <div key={index} className="flex flex-col-reverse items-center w-20 h-full text-center gap-2">

              {/* Order in the code: Background -> Middle -> Top */}

              {/* BACKGROUND: Image and Name */}
              <div className="flex flex-col items-center">
                <img src={player.picture} alt={player.name} className="w-10 h-10 rounded-full border-2" />
                <span className="text-sm font-medium mt-1 truncate w-full">{player.name.slice(0, 12)}</span>
              </div>

              {/* MIDDLE: The bar with dynamic height */}
              <div
                className={`w-1/2 h-full rounded-t-md transition-all duration-700 ease-out ${isWinner ? 'bg-yellow-400' : 'bg-indigo-500'}`}
                style={{ height: barHeight }}
              ></div>

              {/* TOP: Crown and Score */}
              <div className="flex flex-col items-center">
                <span className="text-2xl h-8 flex items-center justify-center" title={isWinner ? "Winner!" : ""}>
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
        className="mt-8 px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition cursor-pointer"
      >
        Back to Lobby
      </button>
    </div>
  );
}