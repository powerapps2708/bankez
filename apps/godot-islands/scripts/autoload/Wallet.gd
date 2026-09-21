extends Node

## The single coin wallet. Later this reads the WonderRank API balance
## instead of (or in addition to) the local save. Do not invent a
## second currency here.

signal coins_changed(balance: int)


func balance() -> int:
	return int(SaveManager.data.get("coins", 0))


func set_balance(value: int) -> void:
	SaveManager.data["coins"] = max(value, 0)
	SaveManager.save()
	coins_changed.emit(balance())


func earn(amount: int, _reason: String = "") -> void:
	if amount <= 0:
		return
	set_balance(balance() + amount)


func spend(amount: int, _reason: String = "") -> bool:
	if amount <= 0:
		return true
	if balance() < amount:
		return false
	set_balance(balance() - amount)
	return true


## Hook for the React Native / API wallet. Safe to call; no-op until wired.
func sync_from_app(_access_token: String = "") -> void:
	pass
