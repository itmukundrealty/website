export interface YouTubePlayer {
    pauseVideo(): void;
}

declare global {
    interface Window {
        YT?: {
            Player: new (
                iframe: HTMLIFrameElement,
                options: { events: { onStateChange(event: { data: number }): void } },
            ) => YouTubePlayer;
        };
        onYouTubeIframeAPIReady?: () => void;
    }
}
