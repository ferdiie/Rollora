package com.ferdiie.rollora.phototrash

import expo.modules.kotlin.activityresult.AppContextActivityResultLauncher
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class PhotoTrashModule : Module() {
  private lateinit var trashLauncher: AppContextActivityResultLauncher<TrashInput, Boolean>

  override fun definition() = ModuleDefinition {
    Name("PhotoTrash")

    AsyncFunction("trash") Coroutine { uris: List<String> ->
      trashLauncher.launch(TrashInput(ArrayList(uris)))
    }

    RegisterActivityContracts {
      trashLauncher = registerForActivityResult(TrashContract(this@PhotoTrashModule))
    }
  }
}
