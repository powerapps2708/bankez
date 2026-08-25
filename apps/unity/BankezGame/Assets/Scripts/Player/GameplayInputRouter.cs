using UnityEngine;

namespace Bankez.Player
{
    /// <summary>Central gameplay input — avoids per-frame FindObjectOfType.</summary>
    public sealed class GameplayInputRouter : MonoBehaviour
    {
        private static GameplayInputRouter instance;

        [SerializeField] private MonoBehaviour activeSourceBehaviour;

        private IGameplayInputSource activeSource;

        public static GameplayInputRouter Instance => instance;

        public IGameplayInputSource ActiveSource
        {
            get
            {
                if (activeSource == null && activeSourceBehaviour is IGameplayInputSource src)
                {
                    activeSource = src;
                }
                return activeSource;
            }
        }

        private void Awake()
        {
            if (instance != null && instance != this)
            {
                Destroy(gameObject);
                return;
            }

            instance = this;
            DontDestroyOnLoad(gameObject);
            ResolveSource();
        }

        public void SetSource(IGameplayInputSource source)
        {
            activeSource = source;
            activeSourceBehaviour = source as MonoBehaviour;
        }

        private void ResolveSource()
        {
            if (activeSourceBehaviour is IGameplayInputSource typed)
            {
                activeSource = typed;
                return;
            }

            var editor = FindObjectOfType<EditorKeyboardInputSource>();
            if (editor != null)
            {
                SetSource(editor);
            }
        }
    }
}
