using UnityEngine;

namespace Bankez.Player
{
    /// <summary>Marks a cosmetic prefab with its attachment slot — future shop/catalog use.</summary>
    public sealed class PlayerCosmeticAttachment : MonoBehaviour
    {
        [SerializeField] private CharacterAttachmentSlot slot = CharacterAttachmentSlot.Accessory;
        [SerializeField] private string catalogKey;

        public CharacterAttachmentSlot Slot => slot;
        public string CatalogKey => catalogKey;
    }
}
