export interface OpenAiModel {
  id: string;
  object: 'model';
  created: number;
  owned_by: string;
  /** text | image | video | tts | stt | embedding — which v1 route family to call */
  modality?: 'text' | 'image' | 'video' | 'tts' | 'stt' | 'embedding';
  runtime?:
    | 'llamacpp'
    | 'vllm'
    | 'mlx'
    | 'ollama'
    | 'echo'
    | 'diffusion'
    | 'whisper'
    | 'tts'
    | 'embedding';
}
