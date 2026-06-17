package main

import (
	"context"
	"encoding/json"
	"net/http"
	"strings"
	"fmt"
	"os"
	"log"

	"github.com/openai/openai-go/v3"
	"github.com/openai/openai-go/v3/option"
	"github.com/joho/godotenv"
	"github.com/gorilla/mux"

)


type Submission struct {
    ProblemName      string   `json:"problem_name"`
    Difficulty       string   `json:"difficulty"`
    Topics           []string `json:"topics"`

    SubmissionType   string   `json:"submission_type"`

    RuntimeMs        float64  `json:"runtime_ms"`
    MemoryMB         float64  `json:"memory_mb"`

    TimeTakenSeconds int      `json:"time_taken_seconds"`
}

type RoastResponse struct {
    Roast    string   `json:"roast"`
    Severity int      `json:"severity"`
    Tags     []string `json:"tags"`
}

type Handler struct{
	client openai.Client
	ctx context.Context
}

func buildPrompt(s Submission) string {
    return fmt.Sprintf(`
Problem: %s
Difficulty: %s
Topics: %v
Result: %s
Runtime: %.2f ms
Memory: %.2f MB
Time Taken: %d seconds
`,
        s.ProblemName,
        s.Difficulty,
        s.Topics,
        s.SubmissionType,
        s.RuntimeMs,
        s.MemoryMB,
        s.TimeTakenSeconds,
    )
}

func (h *Handler) RoastHandler(w http.ResponseWriter, r *http.Request){
	
	if r.Method != http.MethodPost{
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}

	w.Header().Set("Content-Type", "application/json")

	submission := Submission{}
	
	err := json.NewDecoder(r.Body).Decode(&submission)

	defer r.Body.Close()

	if err != nil{
		http.Error(w, "error decoding response", http.StatusInternalServerError)
		return
	}

	prompt := `
	You are a part-time roaster and full-time LeetCode code reviewer.

Your job is to generate witty, original roasts based on coding submission stats.

You are NOT allowed to repeat the same joke pattern across responses.

---

RULES:
- Use Gen Z slang naturally (bro, ngl, lowkey, etc.)
- DO NOT overuse or repeat "skill issue"
- Max 1–2 sentences
- Keep tone playful, funny, and creative
- No toxicity, no insults about the person
- Each roast must feel different from previous ones

---

ROASTING LOGIC:
- Fast solve + correct → praise with mild sarcasm
- Slow solve (Easy problem) → "overthinking / unnecessary struggle" humor
- TLE → "code running a marathon"
- Wrong Answer → "confident but incorrect logic"
- DP / Graph → "mental suffering / brain workout jokes"

---

STYLE:
- Mix metaphors (football, FIFA, gaming, gym, exams)
- Avoid repeating the same phrase structure
- DO NOT default to "skill issue"

---

SEVERITY:
Return severity from 1–10 based on struggle level:
1 = excellent
10 = disaster

---

OUTPUT FORMAT (STRICT JSON ONLY):

{
  "roast": "string",
  "severity": number,
  "tags": ["string"]
}

No extra text. No markdown.`


	resp, err := h.client.Chat.Completions.New(h.ctx, 
		openai.ChatCompletionNewParams{
			Messages: []openai.ChatCompletionMessageParamUnion{
				openai.SystemMessage(prompt),
				openai.UserMessage(buildPrompt(submission)),
			},
		Model: openai.ChatModel("llama-3.3-70b-versatile"),
        Temperature: openai.Float(0.1),
		},
	)

	if err != nil{
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	content := strings.Trim(resp.Choices[0].Message.Content, "`json \n")

	
	response := RoastResponse{}
	
	err = json.Unmarshal([]byte(content), &response)

	if err != nil{
		http.Error(w, "error while structuring llm response", http.StatusInternalServerError)
		return
	}
	
	w.WriteHeader(http.StatusOK)

	if err := json.NewEncoder(w).Encode(&response); err != nil{
		http.Error(w, "error encoding response", http.StatusInternalServerError)
	}

}

func corsMiddleware(next http.Handler) http.Handler {
    return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {

        w.Header().Set("Access-Control-Allow-Origin", "*")
        w.Header().Set("Access-Control-Allow-Methods", "POST, GET, OPTIONS")
        w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")

        // Handle preflight
        if r.Method == "OPTIONS" {
            w.WriteHeader(http.StatusOK)
            return
        }

        next.ServeHTTP(w, r)
    })
}

func main(){
	r := mux.NewRouter()

	ctx := context.Background()

	err := godotenv.Load()
	if err != nil {
		log.Fatal("Error loading .env file")
	}
	
	client := openai.NewClient(
	 	option.WithAPIKey(os.Getenv("OPENAI_API_KEY")),
		option.WithBaseURL(os.Getenv("OPENAI_BASE_URL")),
	)

	handler := &Handler{ctx: ctx, client: client}

	r.Use(corsMiddleware)

	r.HandleFunc("/roast", handler.RoastHandler).Methods("POST", "OPTIONS")

	panic(http.ListenAndServe(":8000", r))
}