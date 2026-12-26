package com.ferdiie.rollora.phototrash

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.MediaStore
import androidx.activity.result.IntentSenderRequest
import androidx.activity.result.contract.ActivityResultContracts.StartIntentSenderForResult.Companion.ACTION_INTENT_SENDER_REQUEST
import androidx.activity.result.contract.ActivityResultContracts.StartIntentSenderForResult.Companion.EXTRA_INTENT_SENDER_REQUEST
import expo.modules.kotlin.activityresult.AppContextActivityResultContract
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.providers.AppContextProvider
import java.io.Serializable

data class TrashInput(val uris: ArrayList<String>) : Serializable

/** Android's own question about moving photos to its trash. This app never deletes them itself. */
class TrashContract(
  private val appContextProvider: AppContextProvider
) : AppContextActivityResultContract<TrashInput, Boolean> {
  override fun createIntent(context: Context, input: TrashInput): Intent {
    val contentResolver = appContextProvider.appContext.reactContext?.contentResolver
      ?: throw Exceptions.ReactContextLost()
    val request = MediaStore.createTrashRequest(contentResolver, input.uris.map(Uri::parse), true)
    return Intent(ACTION_INTENT_SENDER_REQUEST)
      .putExtra(EXTRA_INTENT_SENDER_REQUEST, IntentSenderRequest.Builder(request.intentSender).build())
  }

  override fun parseResult(input: TrashInput, resultCode: Int, intent: Intent?): Boolean =
    resultCode == Activity.RESULT_OK
}
