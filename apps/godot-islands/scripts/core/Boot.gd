extends Node


func _ready() -> void:
	call_deferred("_boot")


func _boot() -> void:
	if GameState.current_island_id == "burning_canyon":
		get_tree().change_scene_to_file("res://scenes/main.tscn")
	else:
		get_tree().change_scene_to_file("res://scenes/rainy_tp.tscn")
